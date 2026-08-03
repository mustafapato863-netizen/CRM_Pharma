import "server-only";

import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/tenant-context";

export async function getTenantSetup() {
  const { tenantId } = await requireTenantContext();
  const [tenant, progress, modules] = await Promise.all([
    prisma.tenant.findUnique({ where: { id: tenantId }, select: { displayName: true, legalName: true, industryProfile: true, operatingMode: true, currency: true, timezone: true, defaultLocale: true, setupCompletedAt: true } }),
    prisma.tenantSetupProgress.findUnique({ where: { tenantId } }),
    prisma.tenantModule.findMany({ where: { tenantId }, select: { moduleKey: true, enabled: true }, orderBy: { moduleKey: "asc" } }),
  ]);
  return { tenant, progress, modules };
}
