import { describe, expect, it } from "vitest";
import {
  calculateAvailableQuantity,
  validateTrackingInput,
} from "@/core/inventory/utils/inventory-rules";

describe("generic inventory rules", () => {
  it("calculates a signed available balance", () => {
    expect(
      calculateAvailableQuantity([
        { direction: "IN", quantity: "12" },
        { direction: "OUT", quantity: 4 },
      ]),
    ).toBe(8);
  });

  it("requires tracking data according to the item mode", () => {
    expect(
      validateTrackingInput({ trackingMode: "LOT", quantity: 2 }),
    ).toContain("lot or serial");
    expect(
      validateTrackingInput({
        trackingMode: "EXPIRY",
        quantity: 2,
        lotNumber: "LOT-1",
      }),
    ).toContain("expiry date");
    expect(
      validateTrackingInput({
        trackingMode: "SERIAL",
        quantity: 1.5,
        lotNumber: "SN-1",
      }),
    ).toContain("whole-number");
  });

  it("accepts an untracked positive quantity", () => {
    expect(
      validateTrackingInput({ trackingMode: "NONE", quantity: 3 }),
    ).toBeNull();
  });
});
