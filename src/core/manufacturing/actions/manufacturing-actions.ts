"use server";

import {
  ItemKind,
  Prisma,
  ProductionOrderStatus,
  QualityCheckStatus,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireTenantPermission } from "@/lib/tenant-context";
import { assertTenantLimit, recordAuditEvent, recordUsageEvent } from "@/core/saas/service";
import {
  calculateBomRequirement,
} from "../utils/manufacturing-rules";
import type {
  CreateBomInput,
  CreateProductionOrderInput,
  ExecuteProductionOrderInput,
  ProductionConsumptionInput,
  ReviewProductionOrderInput,
} from "../types";

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Manufacturing operation failed.";
}

function ensurePositive(value: number, label: string) {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${label} must be greater than zero.`);
}

async function refreshManufacturing() {
  revalidatePath("/manufacturing");
  revalidatePath("/operations");
  revalidatePath("/reports");
  revalidatePath("/dashboard");
}

export async function createBomAction(input: CreateBomInput) {
  const { tenantId, userId } = await requireTenantPermission("manufacturingCreate");
  try {
    const name = input.name.trim().slice(0, 255);
    if (!name) throw new Error("BOM name is required.");
    if (!input.lines.length) throw new Error("A BOM needs at least one input item.");
    if (new Set(input.lines.map((line) => line.inputItemId)).size !== input.lines.length) {
      throw new Error("Each input item can appear only once in a BOM.");
    }

    const bom = await prisma.$transaction(async (tx) => {
      const output = await tx.item.findFirst({
        where: { id: input.outputItemId, tenantId, isActive: true },
        select: { id: true, kind: true, isManufacturable: true },
      });
      if (!output) throw new Error("Output item does not belong to this organization.");
      if (output.kind === ItemKind.SERVICE || !output.isManufacturable) {
        throw new Error("The output item must be marked as manufacturable.");
      }
      const inputItems = await tx.item.findMany({
        where: { tenantId, id: { in: input.lines.map((line) => line.inputItemId) }, isActive: true },
        select: { id: true, kind: true },
      });
      if (inputItems.length !== input.lines.length) throw new Error("One or more input items are invalid.");
      if (inputItems.some((item) => item.kind === ItemKind.SERVICE)) throw new Error("Service items cannot be used as production inputs.");
      if (input.lines.some((line) => line.inputItemId === output.id)) throw new Error("Output item cannot be its own input.");
      for (const line of input.lines) {
        if (!calculateBomRequirement({ quantity: line.quantity, scrapPercent: line.scrapPercent })) {
          throw new Error("BOM quantities and scrap percentages must be valid.");
        }
      }

      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:bom:${tenantId}`}))`;
      const count = await tx.billOfMaterial.count({ where: { tenantId, code: { startsWith: "BOM-" } } });
      const code = input.code?.trim().slice(0, 64) || `BOM-${String(count + 1).padStart(6, "0")}`;
      const created = await tx.billOfMaterial.create({
        data: {
          tenantId,
          code,
          name,
          outputItemId: output.id,
          notes: input.notes?.trim() || null,
          createdById: userId,
          lines: {
            create: input.lines.map((line) => ({
              tenantId,
              inputItemId: line.inputItemId,
              quantity: new Prisma.Decimal(line.quantity),
              unit: line.unit?.trim() || null,
              scrapPercent: new Prisma.Decimal(line.scrapPercent ?? 0),
            })),
          },
        },
        select: { id: true, code: true },
      });
      return created;
    });
    await refreshManufacturing();
    return { success: true, bom } as const;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "BOM code already exists in this organization." } as const;
    }
    return { success: false, error: errorMessage(error) } as const;
  }
}

export async function createProductionOrderAction(input: CreateProductionOrderInput) {
  const { tenantId, userId } = await requireTenantPermission("manufacturingCreate");
  try {
    ensurePositive(input.plannedQuantity, "Planned quantity");
    const order = await prisma.$transaction(async (tx) => {
      await assertTenantLimit(tenantId, "PRODUCTION_ORDERS", 1, tx);
      const [bom, warehouse] = await Promise.all([
        tx.billOfMaterial.findFirst({ where: { id: input.bomId, tenantId, isActive: true }, select: { id: true, outputItemId: true } }),
        tx.warehouse.findFirst({ where: { id: input.warehouseId, tenantId, isActive: true }, select: { id: true } }),
      ]);
      if (!bom) throw new Error("BOM does not belong to this organization.");
      if (!warehouse) throw new Error("Warehouse does not belong to this organization.");
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:production-order:${tenantId}`}))`;
      const count = await tx.productionOrder.count({ where: { tenantId, orderNo: { startsWith: "MO-" } } });
      const orderNo = `MO-${new Date().getFullYear()}-${String(count + 1).padStart(6, "0")}`;
      const created = await tx.productionOrder.create({
        data: {
          tenantId,
          orderNo,
          bomId: bom.id,
          outputItemId: bom.outputItemId,
          warehouseId: warehouse.id,
          plannedQuantity: new Prisma.Decimal(input.plannedQuantity),
          outputLotNumber: input.outputLotNumber?.trim() || null,
          notes: input.notes?.trim() || null,
          createdById: userId,
          status: ProductionOrderStatus.PLANNED,
          qualityChecks: {
            create: (input.qualityCheckNames ?? [])
              .map((name) => name.trim())
              .filter(Boolean)
              .slice(0, 20)
              .map((name) => ({ tenantId, name })),
          },
        },
        select: { id: true, orderNo: true },
      });
      await recordUsageEvent({ tenantId, metric: "PRODUCTION_ORDERS", eventType: "PRODUCTION_ORDER_CREATED" }, tx);
      await recordAuditEvent({ tenantId, actorUserId: userId, action: "PRODUCTION_ORDER_CREATED", resourceType: "ProductionOrder", resourceId: created.id }, tx);
      return created;
    });
    await refreshManufacturing();
    return { success: true, order } as const;
  } catch (error) {
    return { success: false, error: errorMessage(error) } as const;
  }
}

export async function executeProductionOrderAction(input: ExecuteProductionOrderInput) {
  const { tenantId, userId } = await requireTenantPermission("manufacturingCreate");
  try {
    ensurePositive(input.actualOutputQty, "Actual output quantity");
    const wasteQuantity = Number(input.wasteQuantity ?? 0);
    if (!Number.isFinite(wasteQuantity) || wasteQuantity < 0) throw new Error("Waste quantity is invalid.");

    await prisma.$transaction(async (tx) => {
      const order = await tx.productionOrder.findFirst({
        where: { id: input.orderId, tenantId },
        include: { bom: { include: { lines: true } }, outputItem: true, qualityChecks: true },
      });
      if (!order) throw new Error("Production order does not belong to this organization.");
      if (order.status !== ProductionOrderStatus.PLANNED && order.status !== ProductionOrderStatus.IN_PROGRESS) {
        throw new Error("Only planned or in-progress orders can be executed.");
      }
      const outputLotNumber = input.outputLotNumber?.trim() || order.outputLotNumber || undefined;
      const rawLines: ProductionConsumptionInput[] = input.consumptions?.length
        ? input.consumptions
        : order.bom.lines.map((line) => ({
            itemId: line.inputItemId,
            quantity: Number(calculateBomRequirement({ quantity: Number(line.quantity), scrapPercent: Number(line.scrapPercent) })!) * Number(order.plannedQuantity),
            unit: line.unit ?? undefined,
            lotNumber: undefined,
          }));
      if (new Set(rawLines.map((line) => line.itemId)).size !== rawLines.length) throw new Error("Each consumed item can appear only once.");
      const bomInputIds = new Set(order.bom.lines.map((line) => line.inputItemId));
      if (rawLines.some((line) => !bomInputIds.has(line.itemId))) throw new Error("Consumed items must belong to the selected BOM.");

      const inputItems = await tx.item.findMany({ where: { tenantId, id: { in: rawLines.map((line) => line.itemId) }, isActive: true }, select: { id: true, trackingMode: true } });
      if (inputItems.length !== rawLines.length) throw new Error("A consumed item is invalid.");
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:production:${tenantId}:${order.warehouseId}`}))`;
      for (const line of rawLines) {
        ensurePositive(Number(line.quantity), "Consumed quantity");
        const item = inputItems.find((row) => row.id === line.itemId)!;
        if (["LOT", "SERIAL", "EXPIRY"].includes(item.trackingMode) && !line.lotNumber) throw new Error("A lot or serial is required for consumed tracked items.");
        const totals = await tx.inventoryMovement.groupBy({ by: ["direction"], where: { tenantId, itemId: line.itemId, warehouseId: order.warehouseId, ...(line.lotNumber ? { lotNumber: line.lotNumber } : {}) }, _sum: { quantity: true } });
        const available = totals.reduce((sum, row) => sum + (row.direction === "IN" ? Number(row._sum.quantity ?? 0) : -Number(row._sum.quantity ?? 0)), 0);
        if (Number(line.quantity) > available) throw new Error(`Insufficient raw material stock for ${line.itemId}. Available: ${available}.`);
      }
      if (["LOT", "SERIAL", "EXPIRY"].includes(order.outputItem.trackingMode) && !outputLotNumber) throw new Error("An output lot or serial is required.");

      const document = await tx.inventoryDocument.create({
        data: { tenantId, documentNo: `PROD-${order.orderNo}`, type: "PRODUCTION", status: "POSTED", warehouseId: order.warehouseId, productionOrderId: order.id, createdById: userId, reference: order.orderNo, notes: "Production consumption and output", postedAt: new Date() },
      });
      for (const line of rawLines) {
        const createdLine = await tx.inventoryDocumentLine.create({ data: { tenantId, documentId: document.id, itemId: line.itemId, quantity: new Prisma.Decimal(line.quantity), unit: line.unit || null, lotNumber: line.lotNumber || null } });
        await tx.inventoryMovement.create({ data: { tenantId, documentId: document.id, lineId: createdLine.id, itemId: line.itemId, warehouseId: order.warehouseId, direction: "OUT", quantity: new Prisma.Decimal(line.quantity), lotNumber: line.lotNumber || null, reason: "Production consumption", createdById: userId, productionOrderId: order.id } });
        await tx.productionConsumption.create({ data: { tenantId, orderId: order.id, itemId: line.itemId, quantity: new Prisma.Decimal(line.quantity), unit: line.unit || null, lotNumber: line.lotNumber || null } });
      }
      const outputLine = await tx.inventoryDocumentLine.create({ data: { tenantId, documentId: document.id, itemId: order.outputItemId, quantity: new Prisma.Decimal(input.actualOutputQty), unit: order.outputItem.unit, lotNumber: outputLotNumber || null } });
      await tx.inventoryMovement.create({ data: { tenantId, documentId: document.id, lineId: outputLine.id, itemId: order.outputItemId, warehouseId: order.warehouseId, direction: "IN", quantity: new Prisma.Decimal(input.actualOutputQty), lotNumber: outputLotNumber || null, reason: "Production output", createdById: userId, productionOrderId: order.id } });
      if (wasteQuantity > 0) {
        const wasteLine = await tx.inventoryDocumentLine.create({ data: { tenantId, documentId: document.id, itemId: order.outputItemId, quantity: new Prisma.Decimal(wasteQuantity), unit: order.outputItem.unit, lotNumber: outputLotNumber || null, notes: "Production waste" } });
        await tx.inventoryMovement.create({ data: { tenantId, documentId: document.id, lineId: wasteLine.id, itemId: order.outputItemId, warehouseId: order.warehouseId, direction: "OUT", quantity: new Prisma.Decimal(wasteQuantity), lotNumber: outputLotNumber || null, reason: "Production waste", createdById: userId, productionOrderId: order.id } });
      }
      await tx.productionOrder.update({ where: { id: order.id }, data: { status: order.qualityChecks.length ? ProductionOrderStatus.QUALITY_REVIEW : ProductionOrderStatus.RELEASED, actualOutputQty: new Prisma.Decimal(input.actualOutputQty), wasteQuantity: new Prisma.Decimal(wasteQuantity), outputLotNumber: outputLotNumber || null, startedAt: order.startedAt ?? new Date(), completedAt: order.qualityChecks.length ? null : new Date() } });
    });
    await refreshManufacturing();
    return { success: true } as const;
  } catch (error) {
    return { success: false, error: errorMessage(error) } as const;
  }
}

export async function reviewProductionOrderAction(input: ReviewProductionOrderInput) {
  const { tenantId, userId } = await requireTenantPermission("manufacturingApprove");
  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.productionOrder.findFirst({ where: { id: input.orderId, tenantId }, include: { qualityChecks: true, outputItem: true } });
      if (!order || order.status !== ProductionOrderStatus.QUALITY_REVIEW) throw new Error("This production order is not awaiting quality review.");
      for (const check of input.checks) {
        if (!Object.values(QualityCheckStatus).includes(check.status)) throw new Error("Quality check status is invalid.");
        const ownedCheck = order.qualityChecks.find((row) => row.id === check.id);
        if (!ownedCheck) throw new Error("Quality check does not belong to this order.");
        await tx.productionQualityCheck.update({ where: { id: check.id }, data: { status: check.status, reading: check.reading?.trim() || null, notes: check.notes?.trim() || null, reviewedById: userId, reviewedAt: new Date() } });
      }
      const statuses = await tx.productionQualityCheck.findMany({ where: { tenantId, productionOrderId: order.id }, select: { status: true } });
      if (input.decision === "RELEASED" && statuses.some((check) => check.status !== QualityCheckStatus.PASS && check.status !== QualityCheckStatus.NOT_APPLICABLE)) throw new Error("All quality checks must pass before release.");
      if (input.decision === "REJECTED" && order.actualOutputQty.gt(0)) {
        const rejectionDocument = await tx.inventoryDocument.create({
          data: { tenantId, documentNo: `REJ-${order.orderNo}`, type: "PRODUCTION", status: "POSTED", warehouseId: order.warehouseId, productionOrderId: order.id, createdById: userId, reference: order.orderNo, notes: "Rejected production output", postedAt: new Date() },
        });
        const rejectionLine = await tx.inventoryDocumentLine.create({ data: { tenantId, documentId: rejectionDocument.id, itemId: order.outputItemId, quantity: order.actualOutputQty, unit: order.outputItem.unit, lotNumber: order.outputLotNumber, notes: "Quality rejection" } });
        await tx.inventoryMovement.create({ data: { tenantId, documentId: rejectionDocument.id, lineId: rejectionLine.id, itemId: order.outputItemId, warehouseId: order.warehouseId, direction: "OUT", quantity: order.actualOutputQty, lotNumber: order.outputLotNumber, reason: "Rejected production output", createdById: userId, productionOrderId: order.id } });
      }
      await tx.productionOrder.update({ where: { id: order.id }, data: { status: input.decision === "RELEASED" ? ProductionOrderStatus.RELEASED : ProductionOrderStatus.REJECTED, qualityReviewedById: userId, qualityReviewedAt: new Date(), completedAt: new Date() } });
    });
    await refreshManufacturing();
    return { success: true } as const;
  } catch (error) {
    return { success: false, error: errorMessage(error) } as const;
  }
}
