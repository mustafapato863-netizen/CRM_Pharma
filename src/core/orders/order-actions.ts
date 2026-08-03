"use server";

import { CommercialOrderStatus, CommercialOrderType, InventoryMovementDirection, ItemKind, OperationalDocumentType, PartyType, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireTenantPermission } from "@/lib/tenant-context";
import { calculateAvailableQuantity, validateTrackingInput } from "@/core/inventory/utils/inventory-rules";
import type { CreateCommercialOrderInput, FulfillCommercialOrderInput } from "./types";

function parseDate(value?: string) {
  if (!value) return new Date();
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseOptionalDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unable to process commercial order.";
}

function refreshOrderPages() {
  revalidatePath("/orders");
  revalidatePath("/operations");
  revalidatePath("/stock");
  revalidatePath("/reports");
  revalidatePath("/dashboard");
}

export async function createCommercialOrderAction(input: CreateCommercialOrderInput) {
  const { tenantId, userId } = await requireTenantPermission(input.type === CommercialOrderType.PURCHASE ? "stockInCreate" : "stockOutCreate");
  const orderDate = parseDate(input.orderDate);
  const expectedDate = parseOptionalDate(input.expectedDate);
  const lines = input.lines
    .map((line) => ({
      itemId: line.itemId.trim(),
      orderedQty: Number(line.orderedQty),
      unit: line.unit?.trim().slice(0, 64) || undefined,
      unitPrice: line.unitPrice === undefined ? undefined : Number(line.unitPrice),
    }))
    .filter((line) => line.itemId);

  if (!orderDate) return { success: false, error: "Order date is invalid." } as const;
  if (!expectedDate && input.expectedDate) return { success: false, error: "Expected date is invalid." } as const;
  if (orderDate > new Date()) return { success: false, error: "Order date cannot be in the future." } as const;
  if (!input.warehouseId.trim() || !input.partyId.trim()) return { success: false, error: "Warehouse and party are required." } as const;
  if (!lines.length) return { success: false, error: "Add at least one order line." } as const;
  if (lines.some((line) => !Number.isFinite(line.orderedQty) || line.orderedQty <= 0)) return { success: false, error: "Ordered quantities must be greater than zero." } as const;
  if (lines.some((line) => line.unitPrice !== undefined && (!Number.isFinite(line.unitPrice) || line.unitPrice < 0))) return { success: false, error: "Unit prices cannot be negative." } as const;
  if (new Set(lines.map((line) => line.itemId)).size !== lines.length) return { success: false, error: "Each item can appear only once per order." } as const;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const [warehouse, party, items] = await Promise.all([
        tx.warehouse.findFirst({ where: { id: input.warehouseId, tenantId, isActive: true }, select: { id: true } }),
        tx.party.findFirst({ where: { id: input.partyId, tenantId, isActive: true }, select: { id: true, type: true } }),
        tx.item.findMany({ where: { id: { in: lines.map((line) => line.itemId) }, tenantId, isActive: true }, select: { id: true, kind: true, isPurchasable: true, isSellable: true, unit: true } }),
      ]);
      if (!warehouse) throw new Error("Warehouse does not belong to this organization.");
      if (!party) throw new Error("Party does not belong to this organization.");
      if (input.type === CommercialOrderType.PURCHASE && party.type === PartyType.CUSTOMER) throw new Error("Purchase orders require a supplier party.");
      if (input.type === CommercialOrderType.SALES && party.type === PartyType.SUPPLIER) throw new Error("Sales orders require a customer party.");
      if (items.length !== lines.length) throw new Error("One or more items do not belong to this organization.");
      if (items.some((item) => item.kind === ItemKind.SERVICE)) throw new Error("Service items cannot be ordered through inventory orders.");
      if (input.type === CommercialOrderType.PURCHASE && items.some((item) => !item.isPurchasable)) throw new Error("One or more items are not purchasable.");
      if (input.type === CommercialOrderType.SALES && items.some((item) => !item.isSellable)) throw new Error("One or more items are not sellable.");

      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:order:${tenantId}`}))`;
      const prefix = input.type === CommercialOrderType.PURCHASE ? "PO" : "SO";
      const year = orderDate.getFullYear();
      const count = await tx.commercialOrder.count({ where: { tenantId, orderNo: { startsWith: `${prefix}-${year}-` } } });
      const orderNo = `${prefix}-${year}-${String(count + 1).padStart(6, "0")}`;
      const order = await tx.commercialOrder.create({
        data: {
          tenantId,
          orderNo,
          type: input.type,
          status: CommercialOrderStatus.CONFIRMED,
          warehouseId: warehouse.id,
          partyId: party.id,
          orderDate,
          expectedDate,
          reference: input.reference?.trim().slice(0, 255) || null,
          notes: input.notes?.trim() || null,
          createdById: userId,
          lines: {
            create: lines.map((line) => ({
              tenantId,
              itemId: line.itemId,
              orderedQty: new Prisma.Decimal(line.orderedQty),
              unit: line.unit || null,
              unitPrice: line.unitPrice !== undefined ? new Prisma.Decimal(line.unitPrice) : null,
            })),
          },
        },
        select: { id: true, orderNo: true },
      });
      return order;
    });

    refreshOrderPages();
    return { success: true, data: result } as const;
  } catch (error) {
    return { success: false, error: getErrorMessage(error) } as const;
  }
}

export async function fulfillCommercialOrderAction(input: FulfillCommercialOrderInput) {
  const { tenantId, userId } = await requireTenantPermission("stock");

  try {
    const orderHeader = await prisma.commercialOrder.findFirst({ where: { id: input.orderId, tenantId }, select: { type: true } });
    if (!orderHeader) return { success: false, error: "Order not found." } as const;
    await requireTenantPermission(orderHeader.type === CommercialOrderType.PURCHASE ? "stockInCreate" : "stockOutCreate");

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.commercialOrder.findFirst({
        where: { id: input.orderId, tenantId },
        include: {
          warehouse: { select: { id: true } },
          party: { select: { id: true } },
          lines: { include: { item: { select: { id: true, code: true, kind: true, trackingMode: true, unit: true } } } },
        },
      });
      if (!order) throw new Error("Order not found.");
      if (order.status === CommercialOrderStatus.COMPLETED || order.status === CommercialOrderStatus.CANCELLED) throw new Error("This order cannot be fulfilled in its current status.");

      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:order:${tenantId}:${order.id}`}))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:document:${tenantId}`}))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:inventory:${tenantId}:${order.warehouseId}`}))`;

      const requested = input.lines?.length
        ? input.lines.map((line) => ({ ...line, quantity: Number(line.quantity), lotNumber: line.lotNumber?.trim().slice(0, 128) || undefined }))
        : order.lines.map((line) => ({ orderLineId: line.id, quantity: Number(new Prisma.Decimal(line.orderedQty).minus(line.fulfilledQty)), lotNumber: undefined, expiryDate: undefined }));
      if (!requested.length || requested.some((line) => !Number.isFinite(line.quantity) || line.quantity <= 0)) throw new Error("Fulfillment quantities must be greater than zero.");
      if (new Set(requested.map((line) => line.orderLineId)).size !== requested.length) throw new Error("Each order line can be fulfilled only once per document.");

      const lineById = new Map(order.lines.map((line) => [line.id, line]));
      for (const line of requested) {
        const orderLine = lineById.get(line.orderLineId);
        if (!orderLine) throw new Error("One or more order lines do not belong to this order.");
        const remaining = new Prisma.Decimal(orderLine.orderedQty).minus(orderLine.fulfilledQty);
        if (new Prisma.Decimal(line.quantity).gt(remaining)) throw new Error(`Fulfillment exceeds the remaining quantity for ${orderLine.item.code}.`);
        const trackingError = validateTrackingInput({ trackingMode: orderLine.item.trackingMode, quantity: line.quantity, lotNumber: line.lotNumber, expiryDate: line.expiryDate });
        if (trackingError) throw new Error(trackingError);

        if (order.type === CommercialOrderType.SALES) {
          const totals = await tx.inventoryMovement.groupBy({ by: ["direction"], where: { tenantId, warehouseId: order.warehouseId, itemId: orderLine.itemId, ...(line.lotNumber ? { lotNumber: line.lotNumber } : {}) }, _sum: { quantity: true } });
          const available = calculateAvailableQuantity(totals.map((total) => ({ direction: total.direction, quantity: Number(total._sum.quantity ?? 0) })));
          if (line.quantity > available) throw new Error(`Insufficient stock for ${orderLine.item.code}. Available: ${available}.`);
        }
      }

      const documentDate = new Date();
      const year = documentDate.getFullYear();
      const documentType = order.type === CommercialOrderType.PURCHASE ? OperationalDocumentType.RECEIPT : OperationalDocumentType.DELIVERY;
      const prefix = order.type === CommercialOrderType.PURCHASE ? "GRN" : "DEL";
      const documentCount = await tx.inventoryDocument.count({ where: { tenantId, documentNo: { startsWith: `${prefix}-${year}-` } } });
      const document = await tx.inventoryDocument.create({
        data: {
          tenantId,
          documentNo: `${prefix}-${year}-${String(documentCount + 1).padStart(6, "0")}`,
          type: documentType,
          status: "POSTED",
          warehouseId: order.warehouseId,
          partyId: order.partyId,
          commercialOrderId: order.id,
          createdById: userId,
          documentDate,
          reference: order.orderNo,
          notes: `Fulfillment for ${order.orderNo}`,
          postedAt: documentDate,
        },
        select: { id: true, documentNo: true },
      });

      for (const line of requested) {
        const orderLine = lineById.get(line.orderLineId);
        if (!orderLine) continue;
        const quantity = new Prisma.Decimal(line.quantity);
        const createdLine = await tx.inventoryDocumentLine.create({ data: { tenantId, documentId: document.id, itemId: orderLine.itemId, quantity, unit: orderLine.unit || orderLine.item.unit || null, unitCost: orderLine.unitPrice, lotNumber: line.lotNumber || null, expiryDate: line.expiryDate ? new Date(line.expiryDate) : null, notes: `Fulfillment for ${order.orderNo}` } });
        await tx.inventoryMovement.create({ data: { tenantId, documentId: document.id, lineId: createdLine.id, itemId: orderLine.itemId, warehouseId: order.warehouseId, direction: order.type === CommercialOrderType.PURCHASE ? InventoryMovementDirection.IN : InventoryMovementDirection.OUT, quantity, unitCost: orderLine.unitPrice, lotNumber: line.lotNumber || null, expiryDate: line.expiryDate ? new Date(line.expiryDate) : null, reason: `Fulfillment for ${order.orderNo}`, occurredAt: documentDate, createdById: userId } });
        await tx.commercialOrderLine.update({ where: { id: orderLine.id }, data: { fulfilledQty: { increment: quantity } } });
      }

      const updatedLines = await tx.commercialOrderLine.findMany({ where: { orderId: order.id }, select: { orderedQty: true, fulfilledQty: true } });
      const isComplete = updatedLines.every((line) => new Prisma.Decimal(line.fulfilledQty).gte(line.orderedQty));
      await tx.commercialOrder.update({ where: { id: order.id }, data: { status: isComplete ? CommercialOrderStatus.COMPLETED : CommercialOrderStatus.PARTIALLY_FULFILLED } });
      return { documentNo: document.documentNo };
    });

    refreshOrderPages();
    return { success: true, data: result } as const;
  } catch (error) {
    return { success: false, error: getErrorMessage(error) } as const;
  }
}
