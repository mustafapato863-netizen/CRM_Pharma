import type { CommercialOrderStatus, CommercialOrderType, ItemKind, TrackingMode } from "@prisma/client";

export type CommercialOrderLineInput = {
  itemId: string;
  orderedQty: number;
  unit?: string;
  unitPrice?: number;
};

export type CreateCommercialOrderInput = {
  type: CommercialOrderType;
  warehouseId: string;
  partyId: string;
  orderDate?: string;
  expectedDate?: string;
  reference?: string;
  notes?: string;
  lines: CommercialOrderLineInput[];
};

export type FulfillCommercialOrderLineInput = {
  orderLineId: string;
  quantity: number;
  lotNumber?: string;
  expiryDate?: string;
};

export type FulfillCommercialOrderInput = {
  orderId: string;
  lines?: FulfillCommercialOrderLineInput[];
};

export type CommercialOrderWorkspaceItem = {
  id: string;
  code: string;
  name: string;
  kind: ItemKind;
  trackingMode: TrackingMode;
  unit: string | null;
  isPurchasable: boolean;
  isSellable: boolean;
};

export type CommercialOrderWorkspaceRow = {
  id: string;
  orderNo: string;
  type: CommercialOrderType;
  status: CommercialOrderStatus;
  orderDate: string;
  expectedDate: string | null;
  warehouseName: string;
  partyName: string;
  reference: string | null;
  lines: Array<{
    id: string;
    itemId: string;
    itemCode: string;
    itemName: string;
    trackingMode: TrackingMode;
    unit: string | null;
    orderedQty: string;
    fulfilledQty: string;
    remainingQty: string;
    unitPrice: string | null;
  }>;
};
