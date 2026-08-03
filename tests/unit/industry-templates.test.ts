import { describe, expect, it } from "vitest";
import { getIndustryTemplate } from "@/core/onboarding/templates";

describe("industry templates", () => {
  it("provides manufacturing modules for food manufacturing", () => {
    const template = getIndustryTemplate("FOOD_MANUFACTURING");
    expect(template.modules).toContain("manufacturing");
    expect(template.categories.map((category) => category.slug)).toContain("raw-materials");
  });

  it("is stable and safe to apply repeatedly", () => {
    const first = getIndustryTemplate("WHOLESALE");
    const second = getIndustryTemplate("WHOLESALE");
    expect(second).toEqual(first);
  });
});
