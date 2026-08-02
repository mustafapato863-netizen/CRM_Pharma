import { describe, expect, it } from "vitest";
import { nextProductCode, nextProductCodeFromCodes } from "@/features/products/utils/code";

describe("test infrastructure", () => {
  it("runs a real unit test", () => {
    expect(2 + 2).toBe(4);
  });

  it("generates the next product code without reusing existing codes", () => {
    expect(nextProductCode()).toBe("PRD-000001");
    expect(nextProductCode("PRD-000009")).toBe("PRD-000010");
    expect(nextProductCodeFromCodes(["MED-001", "PRD-000002", "PRD-000010"])).toBe(
      "PRD-000011",
    );
  });
});
