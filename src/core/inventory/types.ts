import type {
  InventoryMovementDirection,
  ItemKind,
  OperationalDocumentStatus,
  OperationalDocumentType,
  TrackingMode,
} from "@prisma/client";

export type InventoryDocumentInputType = Extract<
  OperationalDocumentType,
  "RECEIPT" | "DELIVERY" | "TRANSFER" | "ADJUSTMENT" | "RETURN"
>;

export type InventoryDocumentLineInput = {
  itemId: string;
  quantity: number;
  unit?: string;
  unitCost?: number;
  lotNumber?: string;
  expiryDate?: string;
  notes?: string;
  direction?: "IN" | "OUT";
};

export type CreateInventoryDocumentInput = {
  type: InventoryDocumentInputType;
  warehouseId: string;
  targetWarehouseId?: string;
  partyId?: string;
  sourceDocumentId?: string;
  returnDirection?: "FROM_CUSTOMER" | "TO_SUPPLIER";
  documentDate?: string;
  reference?: string;
  notes?: string;
  lines: InventoryDocumentLineInput[];
};

export type InventoryWorkspaceItem = {
  id: string;
  code: string;
  name: string;
  kind: ItemKind;
  trackingMode: TrackingMode;
  unit: string | null;
  isPurchasable: boolean;
  isSellable: boolean;
  balances: Record<string, string>;
};

export type InventoryWorkspaceDocument = {
  id: string;
  documentNo: string;
  type: OperationalDocumentType;
  status: OperationalDocumentStatus;
  documentDate: string;
  warehouseName: string;
  partyName: string | null;
  lineCount: number;
};

export type InventoryWorkspaceMovement = {
  direction: InventoryMovementDirection;
  quantity: string;
};
