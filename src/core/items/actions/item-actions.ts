"use server";

import { ItemKind, Prisma, TrackingMode } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireTenantPermission } from "@/lib/tenant-context";
import { assertTenantLimit, recordAuditEvent, recordUsageEvent } from "@/core/saas/service";
import type { CreateCoreItemInput } from "../types";
import { nextCoreItemCode } from "../utils/item-code";

function normalize(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export async function createCoreItemAction(input: CreateCoreItemInput) {
  const { tenantId, userId } = await requireTenantPermission("productsCreate");
  const name = input.name.trim().slice(0, 255);
  if (!name) return { success: false, error: "Item name is required." } as const;
  if (!Object.values(ItemKind).includes(input.kind)) {
    return { success: false, error: "Item kind is invalid." } as const;
  }

  const trackingMode = input.trackingMode ?? TrackingMode.NONE;
  if (!Object.values(TrackingMode).includes(trackingMode)) {
    return { success: false, error: "Tracking mode is invalid." } as const;
  }

  try {
    const item = await prisma.$transaction(async (tx) => {
      await assertTenantLimit(tenantId, "ITEMS", 1, tx);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crm:item-code:${tenantId}`}))`;
      const existing = await tx.item.findMany({
        where: { tenantId, code: { startsWith: "ITEM-" } },
        select: { code: true },
      });
      const code = input.code?.trim().slice(0, 64) || nextCoreItemCode(existing.map((row) => row.code));

      const created = await tx.item.create({
        data: {
          tenantId,
          code,
          name,
          searchName: normalize(name),
          kind: input.kind,
          trackingMode,
          unit: input.unit?.trim().slice(0, 64) || null,
          categoryId: input.categoryId || null,
          unitOfMeasureId: input.unitOfMeasureId || null,
          isPurchasable: input.isPurchasable ?? true,
          isSellable: input.isSellable ?? true,
          isManufacturable: input.isManufacturable ?? false,
        },
        select: { id: true, code: true },
      });
      await recordUsageEvent({ tenantId, metric: "ITEMS", eventType: "ITEM_CREATED" }, tx);
      await recordAuditEvent({ tenantId, actorUserId: userId, action: "ITEM_CREATED", resourceType: "Item", resourceId: created.id }, tx);
      return created;
    });

    revalidatePath("/catalog");
    return { success: true, item } as const;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { success: false, error: "Item code already exists in this organization." } as const;
    }
    throw error;
  }
}
