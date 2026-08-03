import type { TrackingMode } from "@prisma/client";

export type InventoryMovementQuantity = {
  direction: "IN" | "OUT";
  quantity: number | string;
};

export function calculateAvailableQuantity(
  movements: InventoryMovementQuantity[],
) {
  return movements.reduce((balance, movement) => {
    const quantity = Number(movement.quantity);
    return movement.direction === "IN" ? balance + quantity : balance - quantity;
  }, 0);
}

export function validateTrackingInput(input: {
  trackingMode: TrackingMode;
  quantity: number;
  lotNumber?: string;
  expiryDate?: string;
}) {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    return "Quantity must be greater than zero.";
  }

  if (input.trackingMode === "SERIAL" && !Number.isInteger(input.quantity)) {
    return "Serial-tracked items require a whole-number quantity.";
  }

  if (
    ["LOT", "SERIAL", "EXPIRY"].includes(input.trackingMode) &&
    !input.lotNumber?.trim()
  ) {
    return "A lot or serial reference is required for this item.";
  }

  if (input.trackingMode === "EXPIRY" && !input.expiryDate) {
    return "An expiry date is required for this item.";
  }

  return null;
}
