import { describe, expect, it } from "vitest";
import { nextCoreItemCode } from "@/core/items/utils/item-code";

describe("generic item code generation", () => {
  it("starts at the first item code when no items exist", () => {
    expect(nextCoreItemCode([])).toBe("ITEM-000001");
  });

  it("uses the highest existing numeric suffix and ignores unrelated codes", () => {
    expect(nextCoreItemCode(["ITEM-000003", "MED-001", "item-000010"])).toBe("ITEM-000011");
  });
});
