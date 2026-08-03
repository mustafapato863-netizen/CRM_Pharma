import "server-only";

import { ItemKind } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import type { StockCountWorkspaceItem, StockCountWorkspaceRow } from "./types";

export async function getStockCountWorkspace() {
  const { tenantId } = await requireTenantContext();
  const [warehouses, items, movementGroups, lotMovements, counts] = await Promise.all([
    prisma.warehouse.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, code: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.item.findMany({
      where: { tenantId, isActive: true, kind: { not: ItemKind.SERVICE } },
      select: { id: true, code: true, name: true, unit: true, trackingMode: true },
      orderBy: [{ name: "asc" }, { code: "asc" }],
      take: 250,
    }),
    prisma.inventoryMovement.groupBy({
      by: ["itemId", "warehouseId", "direction"],
      where: { tenantId },
      _sum: { quantity: true },
    }),
    prisma.inventoryMovement.findMany({
      where: { tenantId, lotNumber: { not: null } },
      select: { itemId: true, warehouseId: true, lotNumber: true, expiryDate: true, direction: true, quantity: true },
      orderBy: { occurredAt: "desc" },
      take: 10000,
    }),
    prisma.inventoryCount.findMany({
      where: { tenantId },
      include: {
        warehouse: { select: { name: true } },
        lines: { include: { item: { select: { id: true, code: true, name: true } } } },
      },
      orderBy: { countDate: "desc" },
      take: 30,
    }),
  ]);

  const expectedByItemWarehouse = new Map<string, number>();
  for (const group of movementGroups) {
    const key = `${group.itemId}:${group.warehouseId}`;
    const current = expectedByItemWarehouse.get(key) ?? 0;
    const amount = Number(group._sum.quantity ?? 0);
    expectedByItemWarehouse.set(key, current + (group.direction === "IN" ? amount : -amount));
  }

  const lotsByItemWarehouse = new Map<string, Map<string, { quantity: number; expiryDate: Date | null }>>();
  for (const movement of lotMovements) {
    if (!movement.lotNumber) continue;
    const warehouseKey = `${movement.itemId}:${movement.warehouseId}`;
    const lots = lotsByItemWarehouse.get(warehouseKey) ?? new Map<string, { quantity: number; expiryDate: Date | null }>();
    const current = lots.get(movement.lotNumber) ?? { quantity: 0, expiryDate: movement.expiryDate };
    current.quantity += movement.direction === "IN" ? Number(movement.quantity) : -Number(movement.quantity);
    if (!current.expiryDate && movement.expiryDate) current.expiryDate = movement.expiryDate;
    lots.set(movement.lotNumber, current);
    lotsByItemWarehouse.set(warehouseKey, lots);
  }

  const workspaceItemsByWarehouse = new Map<string, StockCountWorkspaceItem[]>();
  for (const warehouse of warehouses) {
    workspaceItemsByWarehouse.set(
      warehouse.id,
      items.map((item) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        unit: item.unit,
        trackingMode: item.trackingMode,
        expectedQty: String(expectedByItemWarehouse.get(`${item.id}:${warehouse.id}`) ?? 0),
        lots: Array.from(lotsByItemWarehouse.get(`${item.id}:${warehouse.id}`)?.entries() ?? []).map(([lotNumber, lot]) => ({ lotNumber, expectedQty: String(lot.quantity), expiryDate: lot.expiryDate?.toISOString() ?? null })),
      })),
    );
  }

  const workspaceCounts: StockCountWorkspaceRow[] = counts.map((count) => ({
    id: count.id,
    countNo: count.countNo,
    status: count.status,
    countDate: count.countDate.toISOString(),
    warehouseName: count.warehouse.name,
    notes: count.notes,
    lineCount: count.lines.length,
    varianceTotal: String(count.lines.reduce((sum, line) => sum + Math.abs(Number(line.varianceQty)), 0)),
    lines: count.lines.map((line) => ({
      id: line.id,
      itemId: line.itemId,
      itemName: line.item.name,
      itemCode: line.item.code,
      lotNumber: line.lotNumber,
      expectedQty: line.expectedQty.toString(),
      countedQty: line.countedQty.toString(),
      varianceQty: line.varianceQty.toString(),
    })),
  }));

  return { warehouses, itemsByWarehouse: Object.fromEntries(workspaceItemsByWarehouse), counts: workspaceCounts };
}
