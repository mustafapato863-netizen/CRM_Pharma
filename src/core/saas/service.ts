import "server-only";

import { Prisma, type SaaSPlan, type SubscriptionStatus, type UsageMetric } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getPlanDefinition, isSubscriptionWritable } from "./plans";

type DbClient = typeof prisma | Prisma.TransactionClient;

export async function ensureTenantSubscription(tenantId: string, db: DbClient = prisma) {
  const trialEndsAt = new Date();
  trialEndsAt.setDate(trialEndsAt.getDate() + 14);
  return db.tenantSubscription.upsert({
    where: { tenantId },
    create: { tenantId, plan: "STARTER", status: "TRIALING", trialEndsAt },
    update: {},
  });
}

export async function getTenantUsage(tenantId: string, db: DbClient = prisma) {
  const [users, branches, warehouses, items, productionOrders] = await Promise.all([
    db.tenantMembership.count({ where: { tenantId, status: "ACTIVE" } }),
    db.branch.count({ where: { tenantId, isActive: true } }),
    db.warehouse.count({ where: { tenantId, isActive: true } }),
    db.item.count({ where: { tenantId, isActive: true } }),
    db.productionOrder.count({ where: { tenantId, status: { not: "CANCELLED" } } }),
  ]);
  return { USERS: users, BRANCHES: branches, WAREHOUSES: warehouses, ITEMS: items, PRODUCTION_ORDERS: productionOrders, STORAGE_MB: 0 } satisfies Record<UsageMetric, number>;
}

export async function getTenantPlanContext(tenantId: string, db: DbClient = prisma) {
  const subscription = await ensureTenantSubscription(tenantId, db);
  const usage = await getTenantUsage(tenantId, db);
  const definition = getPlanDefinition(subscription.plan);
  return { subscription, definition, usage };
}

export async function assertTenantWritable(tenantId: string, db: DbClient = prisma) {
  const subscription = await ensureTenantSubscription(tenantId, db);
  if (!isSubscriptionWritable(subscription.status, subscription.trialEndsAt)) {
    throw new Error("This workspace is read-only until its subscription is reactivated.");
  }
  return subscription;
}

export async function assertTenantLimit(tenantId: string, metric: UsageMetric, increment = 1, db: DbClient = prisma) {
  const { definition, usage } = await getTenantPlanContext(tenantId, db);
  const limit = definition.limits[metric];
  if (limit !== null && usage[metric] + increment > limit) {
    throw new Error(`${metric.replaceAll("_", " ")} limit reached for the ${definition.name} plan.`);
  }
  return { limit, current: usage[metric], plan: definition.plan };
}

export async function recordUsageEvent(input: {
  tenantId: string;
  metric: UsageMetric;
  quantity?: number;
  eventType: string;
  metadata?: Prisma.InputJsonValue;
}, db: DbClient = prisma) {
  return db.tenantUsageEvent.create({
    data: {
      tenantId: input.tenantId,
      metric: input.metric,
      quantity: new Prisma.Decimal(input.quantity ?? 1),
      eventType: input.eventType,
      metadata: input.metadata ?? {},
    },
  });
}

export async function recordAuditEvent(input: {
  tenantId?: string;
  actorUserId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Prisma.InputJsonValue;
}, db: DbClient = prisma) {
  return db.tenantAuditEvent.create({
    data: {
      tenantId: input.tenantId,
      actorUserId: input.actorUserId,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      metadata: input.metadata ?? {},
    },
  });
}

export type SubscriptionSummary = Awaited<ReturnType<typeof getTenantPlanContext>>;
export type SubscriptionPlan = SaaSPlan;
export type SubscriptionState = SubscriptionStatus;
