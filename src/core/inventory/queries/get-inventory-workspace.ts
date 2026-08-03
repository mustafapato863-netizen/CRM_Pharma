import "server-only";

import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import type {
  InventoryWorkspaceDocument,
  InventoryWorkspaceItem,
} from "../types";

export async function getInventoryWorkspace() {
  const { tenantId } = await requireTenantContext();

  const [warehouses, items, movementGroups, documents] = await Promise.all([
    prisma.warehouse.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, code: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.item.findMany({
      where: { tenantId, isActive: true, OR: [{ isPurchasable: true }, { isSellable: true }] },
      select: {
        id: true,
        code: true,
        name: true,
        kind: true,
        trackingMode: true,
        unit: true,
        isPurchasable: true,
        isSellable: true,
      },
      orderBy: [{ name: "asc" }, { code: "asc" }],
    }),
    prisma.inventoryMovement.groupBy({
      by: ["itemId", "warehouseId", "direction"],
      where: { tenantId },
      _sum: { quantity: true },
    }),
    prisma.inventoryDocument.findMany({
      where: { tenantId },
      select: {
        id: true,
        documentNo: true,
        type: true,
        status: true,
        documentDate: true,
        warehouse: { select: { name: true } },
        party: { select: { name: true } },
        _count: { select: { lines: true } },
      },
      orderBy: { documentDate: "desc" },
      take: 100,
    }),
  ]);

  const balances = new Map<string, Record<string, string>>();
  for (const group of movementGroups) {
    const key = `${group.itemId}:${group.warehouseId}`;
    const byWarehouse = balances.get(group.itemId) ?? {};
    const current = Number(byWarehouse[group.warehouseId] ?? 0);
    const amount = Number(group._sum.quantity ?? 0);
    byWarehouse[group.warehouseId] = String(
      current + (group.direction === "IN" ? amount : -amount),
    );
    balances.set(group.itemId, byWarehouse);
  }

  const workspaceItems: InventoryWorkspaceItem[] = items.map((item) => ({
    ...item,
    balances: balances.get(item.id) ?? {},
  }));

  const workspaceDocuments: InventoryWorkspaceDocument[] = documents.map(
    (document) => ({
      id: document.id,
      documentNo: document.documentNo,
      type: document.type,
      status: document.status,
      documentDate: document.documentDate.toISOString(),
      warehouseName: document.warehouse.name,
      partyName: document.party?.name ?? null,
      lineCount: document._count.lines,
    }),
  );

  return { warehouses, items: workspaceItems, documents: workspaceDocuments };
}
