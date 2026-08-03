import "server-only";

import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import type { ManufacturingBomRow, ManufacturingOrderRow } from "../types";

export async function getManufacturingWorkspace() {
  const { tenantId } = await requireTenantContext();
  const [boms, orders, items, warehouses] = await Promise.all([
    prisma.billOfMaterial.findMany({
      where: { tenantId, isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        outputItem: { select: { name: true } },
        _count: { select: { lines: true } },
      },
      orderBy: [{ name: "asc" }, { code: "asc" }],
    }),
    prisma.productionOrder.findMany({
      where: { tenantId },
      select: {
        id: true,
        orderNo: true,
        status: true,
        plannedQuantity: true,
        actualOutputQty: true,
        wasteQuantity: true,
        outputItem: { select: { name: true } },
        warehouse: { select: { name: true } },
        qualityChecks: { select: { id: true, name: true, status: true } },
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.item.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, code: true, name: true, kind: true, isManufacturable: true, unit: true },
      orderBy: { name: "asc" },
    }),
    prisma.warehouse.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, code: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const bomRows: ManufacturingBomRow[] = boms.map((bom) => ({
    id: bom.id,
    code: bom.code,
    name: bom.name,
    outputItemName: bom.outputItem.name,
    lineCount: bom._count.lines,
    isActive: true,
  }));
  const orderRows: ManufacturingOrderRow[] = orders.map((order) => ({
    id: order.id,
    orderNo: order.orderNo,
    status: order.status,
    plannedQuantity: order.plannedQuantity.toString(),
    actualOutputQty: order.actualOutputQty.toString(),
    wasteQuantity: order.wasteQuantity.toString(),
    outputItemName: order.outputItem.name,
    warehouseName: order.warehouse.name,
    qualityCheckCount: order.qualityChecks.length,
    qualityChecks: order.qualityChecks,
    createdAt: order.createdAt.toISOString(),
  }));

  return { boms: bomRows, orders: orderRows, items, warehouses };
}
