import type { SaaSPlan, SubscriptionStatus, UsageMetric } from "@prisma/client";

export type PlanDefinition = {
  plan: SaaSPlan;
  name: string;
  description: string;
  limits: Record<UsageMetric, number | null>;
  modules: string[];
};

export const planCatalog: Record<SaaSPlan, PlanDefinition> = {
  STARTER: {
    plan: "STARTER",
    name: "Starter",
    description: "Core inventory and daily operations for a small team.",
    limits: { USERS: 3, BRANCHES: 1, WAREHOUSES: 1, ITEMS: 500, PRODUCTION_ORDERS: 50, STORAGE_MB: 1024 },
    modules: ["catalog", "stock", "purchases", "sales", "payments", "reports", "assistantFaq"],
  },
  GROWTH: {
    plan: "GROWTH",
    name: "Growth",
    description: "Multi-location operations with manufacturing and internal knowledge.",
    limits: { USERS: 15, BRANCHES: 5, WAREHOUSES: 10, ITEMS: 5000, PRODUCTION_ORDERS: 500, STORAGE_MB: 10240 },
    modules: ["catalog", "stock", "operations", "manufacturing", "purchases", "sales", "payments", "reports", "assistantKnowledge"],
  },
  ADVANCED: {
    plan: "ADVANCED",
    name: "Advanced",
    description: "Flexible limits and advanced support for growing operations.",
    limits: { USERS: null, BRANCHES: null, WAREHOUSES: null, ITEMS: null, PRODUCTION_ORDERS: null, STORAGE_MB: null },
    modules: ["catalog", "stock", "operations", "manufacturing", "purchases", "sales", "payments", "reports", "assistantAdvanced", "quality"],
  },
};

export function getPlanDefinition(plan: SaaSPlan) {
  return planCatalog[plan];
}

export function isSubscriptionWritable(status: SubscriptionStatus, trialEndsAt: Date | null, now = new Date()) {
  if (status === "SUSPENDED" || status === "CANCELLED") return false;
  if (status === "TRIALING" && trialEndsAt && trialEndsAt < now) return false;
  return true;
}

export function subscriptionLabel(status: SubscriptionStatus) {
  return status.replaceAll("_", " ").toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}
