import { describe, expect, it } from "vitest";
import { calculateDurationPrice, defaultPricingCatalog } from "@/core/saas/pricing";

describe("SaaS pricing catalog", () => {
  it("calculates quarterly pricing with the configured discount", () => {
    const basic = defaultPricingCatalog.plans[0];
    const quarterly = defaultPricingCatalog.durations.find((item) => item.key === "QUARTERLY");

    expect(quarterly).toBeDefined();
    const result = calculateDurationPrice(basic.monthlyPrice, quarterly!);

    expect(result).toMatchObject({
      gross: 897,
      discountValue: 89.7,
      total: 807.3,
    });
    expect(result.monthlyEquivalent).toBeCloseTo(269.1, 6);
  });

  it("keeps discounts within a safe range", () => {
    const duration = { ...defaultPricingCatalog.durations[0], months: 12, discount: 140 };

    expect(calculateDurationPrice(100, duration).total).toBe(0);
  });
});
