"use server";

import { ItemKind, InventoryCountStatus, InventoryMovementDirection, OperationalDocumentType, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireTenantPermission } from "@/lib/tenant-context";
import type { CreateStockCountInput } from "./types";
import { calculateAvailableQuantity } from "../utils/inventory-rules";

function parseDate(value?: string) {
  if (!value) return new Date();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function decimal(value: number) {
  return new Prisma.Decimal(value);
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to process stock count.";
}

function refreshStockCountPages() {
  revalidatePath("/inventory/counts");
  revalidatePath("/operations");
  revalidatePath("/stock");
  revalidatePath("/reports");
  revalidatePath("/dashboard");
}

async function getExpectedQuantity(
  tx: Prisma.TransactionClient,
  tenantId: string,
  warehouseId: string,
  itemId: string,
  lotNumber?: string,
) {
  const totals = await tx.inventoryMovement.groupBy({
    by: ["direction"],
    where: {
      tenantId,
      warehouseId,
      itemId,
      ...(lotNumber ? { lotNumber } : {}),
    },
    _sum: { quantity: true },
  });

  return calculateAvailableQuantity(
    totals.map((total) => ({
      direction: total.direction,
      quantity: Number(total._sum.quantity ?? 0),
    })),
  );
}

export async function createStockCountAction(input: CreateStockCountInput) {
  const { tenantId, userId } = await requireTenantPermission("stockAdjustCreate");
  const countDate = parseDate(input.countDate);
  const lines = input.lines
    .map((line) => ({
      itemId: line.itemId.trim(),
      countedQty: Number(line.countedQty),
      lotNumber: line.lotNumber?.trim().slice(0, 128) || undefined,
      expiryDate: line.expiryDate || undefined,
      notes: line.notes?.trim() || undefined,
    }))
    .filter((line) => line.itemId);

  if (!countDate) return { success: false, error: "Count date is invalid." } as const;
  if (countDate > new Date()) return { success: false, error: "Count date cannot be in the future." } as const;
  if (!input.warehouseId.trim()) return { success: false, error: "A warehouse is required." } as const;
  if (!lines.length) return { success: false, error: "Add at least one item to the count." } as const;
  if (lines.some((line) => !Number.isFinite(line.countedQty) || line.countedQty < 0)) {
    return { success: false, error: "Counted quantities must be zero or greater." } as const;
  }
  if (new Set(lines.map((line) => `${line.itemId}:${line.lotNumber ?? ""}`)).size !== lines.length) {
    return { success: false, error: "Each item and lot can appear only once per count." } as const;
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const warehouse = await tx.warehouse.findFirst({
        where: { id: input.warehouseId, tenantId, isActive: true },
        select: { id: true },
      });
      if (!warehouse) throw new Error("Warehouse does not belong to this organization.");

      const items = await tx.item.findMany({
        where: { tenantId, id: { in: lines.map((line) => line.itemId) }, isActive: true },
        select: { id: true, kind: true, trackingMode: true, unit: true },
      });
      if (items.length !== lines.length) throw new Error("One or more items do not belong to this organization.");
      if (items.some((item) => item.kind === ItemKind.SERVICE)) throw new Error("Service items cannot be counted in inventory.");
      const itemById = new Map(items.map((item) => [item.id, item]));

      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:inventory:${tenantId}:${warehouse.id}`}))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:document:${tenantId}`}))`;

      const year = countDate.getFullYear();
      const count = await tx.inventoryCount.count({
        where: { tenantId, countNo: { startsWith: `CNT-${year}-` } },
      });
      const countNo = `CNT-${year}-${String(count + 1).padStart(6, "0")}`;
      const stockCount = await tx.inventoryCount.create({
        data: {
          tenantId,
          warehouseId: warehouse.id,
          countNo,
          countDate,
          notes: input.notes?.trim() || null,
          createdById: userId,
          lines: {
            create: await Promise.all(lines.map(async (line) => {
              const item = itemById.get(line.itemId);
              if (!item) throw new Error("Item is not available.");
              if (item.trackingMode !== "NONE" && !line.lotNumber) throw new Error(`A lot or serial reference is required for item ${line.itemId}.`);
              if (item.trackingMode === "EXPIRY" && !line.expiryDate) throw new Error(`An expiry date is required for item ${line.itemId}.`);
              if (item.trackingMode === "SERIAL" && !Number.isInteger(line.countedQty)) throw new Error(`Serial-tracked item ${line.itemId} requires a whole-number quantity.`);
              const expiryDate = line.expiryDate ? new Date(line.expiryDate) : null;
              if (expiryDate && Number.isNaN(expiryDate.getTime())) throw new Error("Expiry date is invalid.");
              const expectedQty = await getExpectedQuantity(tx, tenantId, warehouse.id, line.itemId, line.lotNumber);
              const countedQty = decimal(line.countedQty);
              return {
                tenantId,
                itemId: line.itemId,
                lotNumber: line.lotNumber || null,
                expiryDate,
                unit: item.unit,
                expectedQty: decimal(expectedQty),
                countedQty,
                varianceQty: countedQty.minus(expectedQty),
                notes: line.notes || null,
              };
            })),
          },
        },
        select: { id: true, countNo: true },
      });

      return stockCount;
    });

    refreshStockCountPages();
    return { success: true, data: result } as const;
  } catch (error) {
    return { success: false, error: getErrorMessage(error) } as const;
  }
}

export async function submitStockCountAction(countId: string) {
  const { tenantId } = await requireTenantPermission("stockAdjustCreate");
  try {
    const result = await prisma.inventoryCount.updateMany({
      where: { id: countId, tenantId, status: InventoryCountStatus.DRAFT },
      data: { status: InventoryCountStatus.SUBMITTED },
    });
    if (!result.count) return { success: false, error: "Only draft counts can be submitted." } as const;
    refreshStockCountPages();
    return { success: true } as const;
  } catch (error) {
    return { success: false, error: getErrorMessage(error) } as const;
  }
}

export async function approveStockCountAction(countId: string) {
  const { tenantId, userId } = await requireTenantPermission("stockAdjustApprove");
  try {
    const result = await prisma.$transaction(async (tx) => {
      const stockCount = await tx.inventoryCount.findFirst({
        where: { id: countId, tenantId },
        include: { warehouse: { select: { id: true, name: true } }, lines: true },
      });
      if (!stockCount) throw new Error("Stock count not found.");
      if (stockCount.status !== InventoryCountStatus.SUBMITTED) throw new Error("Only submitted counts can be approved.");

      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:inventory:${tenantId}:${stockCount.warehouseId}`}))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:document:${tenantId}`}))`;

      const itemRows = await tx.item.findMany({
        where: { tenantId, id: { in: stockCount.lines.map((line) => line.itemId) }, isActive: true },
        select: { id: true, unit: true },
      });
      const itemById = new Map(itemRows.map((item) => [item.id, item]));
      for (const line of stockCount.lines) {
        const currentExpected = await getExpectedQuantity(tx, tenantId, stockCount.warehouseId, line.itemId, line.lotNumber ?? undefined);
        const variance = new Prisma.Decimal(line.countedQty).minus(currentExpected);
        await tx.inventoryCountLine.update({
          where: { id: line.id },
          data: { expectedQty: decimal(currentExpected), varianceQty: variance },
        });
        if (variance.isNegative()) {
          const totals = await tx.inventoryMovement.groupBy({
            by: ["direction"],
            where: {
              tenantId,
              warehouseId: stockCount.warehouseId,
              itemId: line.itemId,
              ...(line.lotNumber ? { lotNumber: line.lotNumber } : {}),
            },
            _sum: { quantity: true },
          });
          const available = calculateAvailableQuantity(totals.map((total) => ({ direction: total.direction, quantity: Number(total._sum.quantity ?? 0) })));
          if (variance.abs().gt(available)) throw new Error(`Insufficient stock to post count variance for item ${line.itemId}.`);
        }
      }

      const year = stockCount.countDate.getFullYear();
      const adjustmentCount = await tx.inventoryDocument.count({ where: { tenantId, documentNo: { startsWith: `ADJ-${year}-` } } });
      const document = await tx.inventoryDocument.create({
        data: {
          tenantId,
          documentNo: `ADJ-${year}-${String(adjustmentCount + 1).padStart(6, "0")}`,
          type: OperationalDocumentType.ADJUSTMENT,
          status: "POSTED",
          warehouseId: stockCount.warehouseId,
          inventoryCountId: stockCount.id,
          createdById: userId,
          documentDate: stockCount.countDate,
          reference: stockCount.countNo,
          notes: stockCount.notes?.trim() || `Approved stock count ${stockCount.countNo}`,
          postedAt: new Date(),
        },
        select: { id: true, documentNo: true },
      });

      for (const line of stockCount.lines) {
        const item = itemById.get(line.itemId);
        const currentExpected = await getExpectedQuantity(tx, tenantId, stockCount.warehouseId, line.itemId, line.lotNumber ?? undefined);
        const variance = new Prisma.Decimal(line.countedQty).minus(currentExpected);
        if (variance.isZero()) continue;
        const quantity = variance.abs();
        const direction = variance.isPositive() ? InventoryMovementDirection.IN : InventoryMovementDirection.OUT;
        const createdLine = await tx.inventoryDocumentLine.create({
          data: {
            tenantId,
            documentId: document.id,
            itemId: line.itemId,
            quantity,
            unit: line.unit || item?.unit || null,
            lotNumber: line.lotNumber,
            expiryDate: line.expiryDate,
            notes: line.notes || `Count variance for ${stockCount.countNo}`,
          },
        });
        await tx.inventoryMovement.create({
          data: {
            tenantId,
            documentId: document.id,
            lineId: createdLine.id,
            itemId: line.itemId,
            warehouseId: stockCount.warehouseId,
            direction,
            quantity,
            lotNumber: line.lotNumber,
            expiryDate: line.expiryDate,
            reason: `Approved stock count ${stockCount.countNo}`,
            occurredAt: stockCount.countDate,
            createdById: userId,
          },
        });
      }

      await tx.inventoryCount.update({
        where: { id: stockCount.id },
        data: { status: InventoryCountStatus.APPROVED, approvedById: userId, approvedAt: new Date() },
      });
      return { documentNo: document.documentNo };
    });

    refreshStockCountPages();
    return { success: true, data: result } as const;
  } catch (error) {
    return { success: false, error: getErrorMessage(error) } as const;
  }
}
