"use server";

import {
  InventoryMovementDirection,
  ItemKind,
  OperationalDocumentType,
  PartyType,
  Prisma,
} from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireTenantPermission } from "@/lib/tenant-context";
import type { CreateInventoryDocumentInput } from "../types";
import {
  calculateAvailableQuantity,
  validateTrackingInput,
} from "../utils/inventory-rules";

type MovementPlan = {
  warehouseId: string;
  direction: InventoryMovementDirection;
};

function permissionForType(type: CreateInventoryDocumentInput["type"]) {
  if (type === "RECEIPT") return "stockInCreate" as const;
  if (type === "DELIVERY") return "stockOutCreate" as const;
  if (type === "TRANSFER") return "stockTransferCreate" as const;
  if (type === "ADJUSTMENT") return "stockAdjustApprove" as const;
  return "returnsCreate" as const;
}

function documentPrefix(type: CreateInventoryDocumentInput["type"]) {
  return {
    RECEIPT: "GRN",
    DELIVERY: "DEL",
    TRANSFER: "TRF",
    ADJUSTMENT: "ADJ",
    RETURN: "RET",
  }[type];
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to post inventory document.";
}

function getMovementPlan(
  input: CreateInventoryDocumentInput,
  lineDirection: "IN" | "OUT" | undefined,
): MovementPlan[] {
  if (input.type === "RECEIPT") {
    return [{ warehouseId: input.warehouseId, direction: InventoryMovementDirection.IN }];
  }
  if (input.type === "DELIVERY") {
    return [{ warehouseId: input.warehouseId, direction: InventoryMovementDirection.OUT }];
  }
  if (input.type === "TRANSFER") {
    return [
      { warehouseId: input.warehouseId, direction: InventoryMovementDirection.OUT },
      { warehouseId: input.targetWarehouseId ?? "", direction: InventoryMovementDirection.IN },
    ];
  }
  if (input.type === "RETURN") {
    return [
      {
        warehouseId: input.warehouseId,
        direction:
          input.returnDirection === "FROM_CUSTOMER"
            ? InventoryMovementDirection.IN
            : InventoryMovementDirection.OUT,
      },
    ];
  }
  return [
    {
      warehouseId: input.warehouseId,
      direction:
        lineDirection === "OUT"
          ? InventoryMovementDirection.OUT
          : InventoryMovementDirection.IN,
    },
  ];
}

export async function createInventoryDocumentAction(
  input: CreateInventoryDocumentInput,
) {
  const supportedTypes = ["RECEIPT", "DELIVERY", "TRANSFER", "ADJUSTMENT", "RETURN"];
  if (!supportedTypes.includes(input.type)) {
    return { success: false, error: "This document type is not available yet." } as const;
  }

  if (input.type === "TRANSFER" && !input.targetWarehouseId?.trim()) {
    return { success: false, error: "A target warehouse is required for transfers." } as const;
  }
  if (input.type === "RETURN" && !input.returnDirection) {
    return { success: false, error: "Choose whether the return is from a customer or to a supplier." } as const;
  }
  if (input.type === "RETURN" && !input.sourceDocumentId?.trim()) {
    return { success: false, error: "A source receipt or delivery is required for traceable returns." } as const;
  }
  if (input.type === "ADJUSTMENT" && !input.notes?.trim()) {
    return { success: false, error: "An adjustment reason is required." } as const;
  }

  const { tenantId, userId } = await requireTenantPermission(permissionForType(input.type));
  const lines = input.lines
    .map((line) => ({
      ...line,
      itemId: line.itemId.trim(),
      quantity: Number(line.quantity),
      unit: line.unit?.trim().slice(0, 64) || undefined,
      lotNumber: line.lotNumber?.trim().slice(0, 128) || undefined,
      expiryDate: line.expiryDate || undefined,
    }))
    .filter((line) => line.itemId);

  if (!input.warehouseId.trim()) {
    return { success: false, error: "A warehouse is required." } as const;
  }
  if (lines.length === 0) {
    return { success: false, error: "Add at least one item line." } as const;
  }
  if (new Set(lines.map((line) => line.itemId)).size !== lines.length) {
    return { success: false, error: "Each item can appear only once per document." } as const;
  }

  const documentDate = input.documentDate ? new Date(input.documentDate) : new Date();
  if (Number.isNaN(documentDate.getTime())) {
    return { success: false, error: "Document date is invalid." } as const;
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const sourceWarehouse = await tx.warehouse.findFirst({
        where: { id: input.warehouseId, tenantId, isActive: true },
        select: { id: true },
      });
      if (!sourceWarehouse) {
        throw new Error("Warehouse does not belong to this organization.");
      }

      const targetWarehouse = input.targetWarehouseId
        ? await tx.warehouse.findFirst({
            where: { id: input.targetWarehouseId, tenantId, isActive: true },
            select: { id: true },
          })
        : null;
      if (input.type === "TRANSFER" && (!targetWarehouse || targetWarehouse.id === sourceWarehouse.id)) {
        throw new Error("Target warehouse must be another active warehouse in this organization.");
      }

      const itemRows = await tx.item.findMany({
        where: { tenantId, id: { in: lines.map((line) => line.itemId) }, isActive: true },
        select: {
          id: true,
          kind: true,
          trackingMode: true,
          unit: true,
          isPurchasable: true,
          isSellable: true,
        },
      });
      const itemById = new Map(itemRows.map((item) => [item.id, item]));
      if (itemRows.length !== lines.length) {
        throw new Error("One or more items do not belong to this organization.");
      }

      if (input.partyId) {
        const party = await tx.party.findFirst({
          where: { id: input.partyId, tenantId, isActive: true },
          select: { id: true, type: true },
        });
        if (!party) throw new Error("Party does not belong to this organization.");
        if (input.type === "RETURN" && input.returnDirection === "FROM_CUSTOMER" && party.type === PartyType.SUPPLIER) {
          throw new Error("A return from a customer requires a customer party.");
        }
        if (input.type === "RETURN" && input.returnDirection === "TO_SUPPLIER" && party.type === PartyType.CUSTOMER) {
          throw new Error("A return to a supplier requires a supplier party.");
        }
      }

      if (input.sourceDocumentId) {
        const sourceDocument = await tx.inventoryDocument.findFirst({
          where: { id: input.sourceDocumentId, tenantId, status: "POSTED" },
          include: {
            lines: { select: { itemId: true, quantity: true, lotNumber: true } },
            derivedDocuments: {
              where: { type: OperationalDocumentType.RETURN, status: "POSTED" },
              select: { lines: { select: { itemId: true, quantity: true, lotNumber: true } } },
            },
          },
        });
        if (!sourceDocument) throw new Error("Source document does not belong to this organization.");
        if (input.type === "RETURN") {
          const expectedType = input.returnDirection === "FROM_CUSTOMER"
            ? OperationalDocumentType.DELIVERY
            : OperationalDocumentType.RECEIPT;
          if (sourceDocument.type !== expectedType || sourceDocument.warehouseId !== sourceWarehouse.id) {
            throw new Error("Return source must match the selected return direction and warehouse.");
          }
          const returned = new Map<string, number>();
          for (const derived of sourceDocument.derivedDocuments) {
            for (const line of derived.lines) {
              const key = `${line.itemId}:${line.lotNumber ?? ""}`;
              returned.set(key, (returned.get(key) ?? 0) + Number(line.quantity));
            }
          }
          for (const line of lines) {
            const sourceLine = sourceDocument.lines.find(
              (candidate) => candidate.itemId === line.itemId && (candidate.lotNumber ?? "") === (line.lotNumber ?? ""),
            );
            if (!sourceLine) throw new Error(`Item ${line.itemId} was not included in the source document.`);
            const key = `${line.itemId}:${line.lotNumber ?? ""}`;
            const availableToReturn = Number(sourceLine.quantity) - (returned.get(key) ?? 0);
            if (line.quantity > availableToReturn) {
              throw new Error(`Return quantity for item ${line.itemId} exceeds the remaining source quantity.`);
            }
          }
        }
      }

      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:document:${tenantId}`}))`;
      const warehouseIds = new Set([
        sourceWarehouse.id,
        ...(targetWarehouse ? [targetWarehouse.id] : []),
      ]);
      for (const warehouseId of warehouseIds) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:inventory:${tenantId}:${warehouseId}`}))`;
      }

      for (const line of lines) {
        const item = itemById.get(line.itemId);
        if (!item) throw new Error("Item is not available.");
        if (item.kind === ItemKind.SERVICE) {
          throw new Error("Service items cannot be posted to inventory.");
        }
        if (input.type === "RECEIPT" && !item.isPurchasable) {
          throw new Error("One or more items are not purchasable.");
        }
        if (input.type === "DELIVERY" && !item.isSellable) {
          throw new Error("One or more items are not sellable.");
        }

        const trackingError = validateTrackingInput({
          trackingMode: item.trackingMode,
          quantity: line.quantity,
          lotNumber: line.lotNumber,
          expiryDate: line.expiryDate,
        });
        if (trackingError) throw new Error(trackingError);

        const plans = getMovementPlan(input, line.direction);
        for (const plan of plans.filter((movement) => movement.direction === InventoryMovementDirection.OUT)) {
          const movementTotals = await tx.inventoryMovement.groupBy({
            by: ["direction"],
            where: {
              tenantId,
              itemId: line.itemId,
              warehouseId: plan.warehouseId,
              ...(line.lotNumber ? { lotNumber: line.lotNumber } : {}),
            },
            _sum: { quantity: true },
          });
          const available = calculateAvailableQuantity(
            movementTotals.map((movement) => ({
              direction: movement.direction,
              quantity: Number(movement._sum.quantity ?? 0),
            })),
          );
          if (line.quantity > available) {
            throw new Error(`Insufficient stock for item ${line.itemId}. Available: ${available}.`);
          }
        }
      }

      const prefix = documentPrefix(input.type);
      const year = documentDate.getFullYear();
      const count = await tx.inventoryDocument.count({
        where: { tenantId, documentNo: { startsWith: `${prefix}-${year}-` } },
      });
      const documentNo = `${prefix}-${year}-${String(count + 1).padStart(6, "0")}`;
      const now = new Date();
      const document = await tx.inventoryDocument.create({
        data: {
          tenantId,
          documentNo,
          type: input.type as OperationalDocumentType,
          status: "POSTED",
          warehouseId: sourceWarehouse.id,
          targetWarehouseId: targetWarehouse?.id ?? null,
          partyId: input.partyId || null,
          sourceDocumentId: input.sourceDocumentId || null,
          returnDirection: input.returnDirection || null,
          createdById: userId,
          documentDate,
          reference: input.reference?.trim().slice(0, 255) || null,
          notes: input.notes?.trim() || null,
          postedAt: now,
        },
      });

      for (const line of lines) {
        const createdLine = await tx.inventoryDocumentLine.create({
          data: {
            tenantId,
            documentId: document.id,
            itemId: line.itemId,
            quantity: new Prisma.Decimal(line.quantity),
            unit: line.unit || null,
            unitCost:
              line.unitCost !== undefined && Number.isFinite(line.unitCost)
                ? new Prisma.Decimal(line.unitCost)
                : null,
            lotNumber: line.lotNumber || null,
            expiryDate: line.expiryDate ? new Date(line.expiryDate) : null,
            notes: line.notes?.trim() || null,
          },
        });

        for (const plan of getMovementPlan(input, line.direction)) {
          await tx.inventoryMovement.create({
            data: {
              tenantId,
              documentId: document.id,
              lineId: createdLine.id,
              itemId: line.itemId,
              warehouseId: plan.warehouseId,
              direction: plan.direction,
              quantity: new Prisma.Decimal(line.quantity),
              unitCost:
                line.unitCost !== undefined && Number.isFinite(line.unitCost)
                  ? new Prisma.Decimal(line.unitCost)
                  : null,
              lotNumber: line.lotNumber || null,
              expiryDate: line.expiryDate ? new Date(line.expiryDate) : null,
              reason:
                input.type === "ADJUSTMENT"
                  ? input.notes?.trim() || "Inventory adjustment"
                  : input.type === "RETURN"
                    ? "Inventory return"
                    : input.type === "TRANSFER"
                      ? "Warehouse transfer"
                      : input.type === "RECEIPT"
                        ? "Generic receipt"
                        : "Generic delivery",
              occurredAt: documentDate,
              createdById: userId,
            },
          });
        }
      }

      return { id: document.id, documentNo: document.documentNo };
    });

    revalidatePath("/operations");
    revalidatePath("/stock");
    revalidatePath("/reports");
    revalidatePath("/dashboard");
    return { success: true, data: result } as const;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { success: false, error: "Document number already exists. Try again." } as const;
    }
    return { success: false, error: getErrorMessage(error) } as const;
  }
}
