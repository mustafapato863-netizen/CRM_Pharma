import "server-only";

import type { ItemKind, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";
import type { CoreItemRow } from "../types";

export type CoreItemFilters = {
  q?: string;
  kind?: ItemKind;
  activeOnly?: boolean;
};

export async function getCoreItems(filters: CoreItemFilters = {}): Promise<CoreItemRow[]> {
  const { tenantId } = await requireTenantContext();
  const q = filters.q?.trim();
  const where: Prisma.ItemWhereInput = {
    tenantId,
    ...(filters.kind ? { kind: filters.kind } : {}),
    ...(filters.activeOnly === false ? {} : { isActive: true }),
    ...(q
      ? {
          OR: [
            { code: { contains: q, mode: "insensitive" } },
            { name: { contains: q, mode: "insensitive" } },
            { searchName: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const items = await prisma.item.findMany({
    where,
    orderBy: [{ name: "asc" }, { code: "asc" }],
    include: {
      category: { select: { name: true } },
      unitOfMeasure: { select: { name: true } },
    },
  });

  return items.map((item) => ({
    id: item.id,
    code: item.code,
    name: item.name,
    searchName: item.searchName,
    kind: item.kind,
    trackingMode: item.trackingMode,
    unit: item.unit,
    isPurchasable: item.isPurchasable,
    isSellable: item.isSellable,
    isManufacturable: item.isManufacturable,
    isActive: item.isActive,
    categoryName: item.category?.name ?? null,
    unitOfMeasureName: item.unitOfMeasure?.name ?? null,
    legacyProductId: item.legacyProductId,
  }));
}
