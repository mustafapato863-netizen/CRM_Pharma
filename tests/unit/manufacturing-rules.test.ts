import { describe, expect, it } from "vitest";
import { calculateBomRequirement, calculateYield } from "@/core/manufacturing/utils/manufacturing-rules";

describe("manufacturing rules", () => {
  it("includes scrap in material requirements", () => {
    expect(calculateBomRequirement({ quantity: 10, scrapPercent: 5 })).toBe(10.5);
    expect(calculateBomRequirement({ quantity: 0, scrapPercent: 5 })).toBeNull();
  });

  it("calculates output yield", () => {
    expect(calculateYield({ plannedQuantity: 100, actualOutputQty: 92, wasteQuantity: 8 })).toBe(92);
  });
});
