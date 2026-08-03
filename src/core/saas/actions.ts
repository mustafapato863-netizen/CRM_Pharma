"use server";

import { SaaSPlan, SubscriptionStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isTenantAdmin, requireTenantContext } from "@/lib/tenant-context";
import { ensureTenantSubscription, getTenantPlanContext, recordAuditEvent } from "./service";
import { getPlanDefinition } from "./plans";

export async function requirePlatformAdmin() {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { id: true, isPlatformAdmin: true } });
  if (!user?.isPlatformAdmin) throw new Error("Platform administrator access is required.");
  return user;
}

export async function getSubscriptionWorkspace() {
  const { tenantId, role } = await requireTenantContext();
  if (!isTenantAdmin(role)) throw new Error("Tenant administrator access is required.");
  return getTenantPlanContext(tenantId);
}

export async function changeTenantPlanAction(input: { tenantId: string; plan: SaaSPlan }) {
  const actor = await requirePlatformAdmin();
  if (!Object.values(SaaSPlan).includes(input.plan)) return { success: false, error: "Plan is invalid." } as const;
  try {
    const result = await prisma.$transaction(async (tx) => {
      const current = await ensureTenantSubscription(input.tenantId, tx);
      const subscription = await tx.tenantSubscription.update({ where: { tenantId: input.tenantId }, data: { plan: input.plan, status: current.status === SubscriptionStatus.SUSPENDED ? current.status : SubscriptionStatus.ACTIVE } });
      const enabledModules = new Set(getPlanDefinition(input.plan).modules);
      const existingModules = await tx.tenantModule.findMany({ where: { tenantId: input.tenantId }, select: { moduleKey: true } });
      for (const existingModule of existingModules) {
        await tx.tenantModule.update({ where: { tenantId_moduleKey: { tenantId: input.tenantId, moduleKey: existingModule.moduleKey } }, data: { enabled: enabledModules.has(existingModule.moduleKey) } });
      }
      for (const moduleKey of enabledModules) {
        await tx.tenantModule.upsert({ where: { tenantId_moduleKey: { tenantId: input.tenantId, moduleKey } }, create: { tenantId: input.tenantId, moduleKey, enabled: true, config: {} }, update: { enabled: true } });
      }
      await recordAuditEvent({ tenantId: input.tenantId, actorUserId: actor.id, action: "SUBSCRIPTION_PLAN_CHANGED", resourceType: "TenantSubscription", resourceId: subscription.id, metadata: { from: current.plan, to: input.plan } }, tx);
      return subscription;
    });
    revalidatePath("/subscription");
    revalidatePath("/platform/tenants");
    return { success: true, data: result } as const;
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unable to change plan." } as const;
  }
}

export async function updateTenantStatusAction(input: { tenantId: string; status: SubscriptionStatus; reason?: string }) {
  const actor = await requirePlatformAdmin();
  if (!Object.values(SubscriptionStatus).includes(input.status)) return { success: false, error: "Subscription status is invalid." } as const;
  try {
    const subscription = await prisma.tenantSubscription.upsert({ where: { tenantId: input.tenantId }, create: { tenantId: input.tenantId, status: input.status, suspendedAt: input.status === "SUSPENDED" ? new Date() : null, suspensionReason: input.reason?.trim().slice(0, 500) || null }, update: { status: input.status, suspendedAt: input.status === "SUSPENDED" ? new Date() : null, suspensionReason: input.reason?.trim().slice(0, 500) || null } });
    await recordAuditEvent({ tenantId: input.tenantId, actorUserId: actor.id, action: `SUBSCRIPTION_${input.status}`, resourceType: "TenantSubscription", resourceId: subscription.id, metadata: { reason: input.reason?.trim() || null } });
    revalidatePath("/subscription");
    revalidatePath("/platform/tenants");
    return { success: true } as const;
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Unable to update subscription status." } as const;
  }
}

export async function getPlatformTenantWorkspace() {
  await requirePlatformAdmin();
  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: { subscription: true, _count: { select: { memberships: true, items: true, warehouses: true } } },
  });
  return tenants.map((tenant) => ({ ...tenant, subscription: tenant.subscription ?? null }));
}
