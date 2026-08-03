import "server-only";

import { ItemKind, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import type { CommercialOrderWorkspaceRow } from "./types";

export async function getOrdersWorkspace() {
  const { tenantId } = await requireTenantContext();
  const [warehouses, parties, items, orders] = await Promise.all([
    prisma.warehouse.findMany({ where: { tenantId, isActive: true }, select: { id: true, code: true, name: true }, orderBy: { name: "asc" } }),
    prisma.party.findMany({ where: { tenantId, isActive: true }, select: { id: true, code: true, name: true, type: true }, orderBy: { name: "asc" }, take: 300 }),
    prisma.item.findMany({ where: { tenantId, isActive: true, kind: { not: ItemKind.SERVICE }, OR: [{ isPurchasable: true }, { isSellable: true }] }, select: { id: true, code: true, name: true, kind: true, trackingMode: true, unit: true, isPurchasable: true, isSellable: true }, orderBy: [{ name: "asc" }, { code: "asc" }], take: 300 }),
    prisma.commercialOrder.findMany({ where: { tenantId }, include: { warehouse: { select: { name: true } }, party: { select: { name: true } }, lines: { include: { item: { select: { id: true, code: true, name: true, trackingMode: true } } } } }, orderBy: { orderDate: "desc" }, take: 100 }),
  ]);

  const workspaceOrders: CommercialOrderWorkspaceRow[] = orders.map((order) => ({
    id: order.id,
    orderNo: order.orderNo,
    type: order.type,
    status: order.status,
    orderDate: order.orderDate.toISOString(),
    expectedDate: order.expectedDate?.toISOString() ?? null,
    warehouseName: order.warehouse.name,
    partyName: order.party.name,
    reference: order.reference,
    lines: order.lines.map((line) => ({
      id: line.id,
      itemId: line.itemId,
      itemCode: line.item.code,
      itemName: line.item.name,
      trackingMode: line.item.trackingMode,
      unit: line.unit,
      orderedQty: line.orderedQty.toString(),
      fulfilledQty: line.fulfilledQty.toString(),
      remainingQty: new Prisma.Decimal(line.orderedQty).minus(line.fulfilledQty).toString(),
      unitPrice: line.unitPrice?.toString() ?? null,
    })),
  }));

  return { warehouses, parties, items, orders: workspaceOrders };
}
