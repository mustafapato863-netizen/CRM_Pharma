import type { SaaSPlan, SubscriptionStatus } from "@prisma/client";

export type BillingCustomer = { tenantId: string; email?: string; name?: string };
export type BillingSubscription = { plan: SaaSPlan; status: SubscriptionStatus; providerCustomerId?: string; providerSubscriptionId?: string };

export interface BillingProvider {
  createCustomer(input: BillingCustomer): Promise<{ providerCustomerId: string }>;
  changePlan(input: { providerSubscriptionId: string; plan: SaaSPlan }): Promise<BillingSubscription>;
  cancelSubscription(input: { providerSubscriptionId: string }): Promise<void>;
}

export const manualBillingProvider: BillingProvider = {
  async createCustomer(input) {
    return { providerCustomerId: `manual:${input.tenantId}` };
  },
  async changePlan() {
    throw new Error("A billing provider has not been configured for this environment.");
  },
  async cancelSubscription() {
    throw new Error("A billing provider has not been configured for this environment.");
  },
};
