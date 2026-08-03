"use server";

import { IndustryProfile, OperatingMode, Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireTenantPermission } from "@/lib/tenant-context";
import { assertTenantLimit, recordAuditEvent, recordUsageEvent } from "@/core/saas/service";
import { getIndustryTemplate } from "../templates";

export type CompleteTenantSetupInput = {
  industryProfile: IndustryProfile;
  companySize: "MICRO" | "SMALL" | "MEDIUM";
  operatingMode: OperatingMode;
  currency: string;
  timezone: string;
  defaultLocale: "en" | "ar";
  warehouseName: string;
};

export async function completeTenantSetupAction(input: CompleteTenantSetupInput) {
  const { tenantId, userId } = await requireTenantPermission("setup");
  try {
    if (!Object.values(IndustryProfile).includes(input.industryProfile)) throw new Error("Industry profile is invalid.");
    if (!Object.values(OperatingMode).includes(input.operatingMode)) throw new Error("Operating mode is invalid.");
    if (!/^[A-Z]{3}$/.test(input.currency.trim().toUpperCase())) throw new Error("Currency must be a three-letter code.");
    const template = getIndustryTemplate(input.industryProfile);
    await prisma.$transaction(async (tx) => {
      await tx.tenant.update({
        where: { id: tenantId },
        data: {
          industryProfile: input.industryProfile,
          operatingMode: input.operatingMode,
          currency: input.currency.trim().toUpperCase(),
          timezone: input.timezone.trim().slice(0, 64) || "Africa/Cairo",
          defaultLocale: input.defaultLocale,
          setupCompletedAt: new Date(),
        },
      });
      await tx.tenantSetupProgress.upsert({
        where: { tenantId },
        create: { tenantId, companySize: input.companySize, currentStep: 10, completedAt: new Date() },
        update: { companySize: input.companySize, currentStep: 10, completedAt: new Date() },
      });
      for (const moduleKey of template.modules) {
        await tx.tenantModule.upsert({
          where: { tenantId_moduleKey: { tenantId, moduleKey } },
          create: { tenantId, moduleKey, enabled: true, config: {} },
          update: { enabled: true },
        });
      }
      for (const category of template.categories) {
        await tx.itemCategory.upsert({
          where: { tenantId_slug: { tenantId, slug: category.slug } },
          create: { tenantId, slug: category.slug, name: category.name },
          update: { name: category.name, isActive: true },
        });
      }
      for (const unit of template.units) {
        await tx.unitOfMeasure.upsert({
          where: { tenantId_code: { tenantId, code: unit.code } },
          create: { tenantId, code: unit.code, name: unit.name, symbol: unit.symbol, conversionToBase: new Prisma.Decimal(unit.conversionToBase), isBase: unit.isBase },
          update: { name: unit.name, symbol: unit.symbol, conversionToBase: new Prisma.Decimal(unit.conversionToBase), isBase: unit.isBase },
        });
      }
      const warehouse = await tx.warehouse.findFirst({ where: { tenantId, isActive: true }, select: { id: true } });
      if (!warehouse) {
        await assertTenantLimit(tenantId, "WAREHOUSES", 1, tx);
        const createdWarehouse = await tx.warehouse.create({ data: { tenantId, code: "MAIN", name: input.warehouseName.trim().slice(0, 255) || "Main Warehouse" } });
        await recordUsageEvent({ tenantId, metric: "WAREHOUSES", eventType: "WAREHOUSE_CREATED" }, tx);
        await recordAuditEvent({ tenantId, actorUserId: userId, action: "TENANT_SETUP_COMPLETED", resourceType: "Tenant", resourceId: tenantId, metadata: { warehouseId: createdWarehouse.id, industryProfile: input.industryProfile } }, tx);
      } else {
        await recordAuditEvent({ tenantId, actorUserId: userId, action: "TENANT_SETUP_COMPLETED", resourceType: "Tenant", resourceId: tenantId, metadata: { warehouseId: warehouse.id, industryProfile: input.industryProfile } }, tx);
      }
    });
    revalidatePath("/setup");
    revalidatePath("/catalog");
    revalidatePath("/operations");
    revalidatePath("/manufacturing");
    return { success: true } as const;
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Setup failed." } as const;
  }
}
