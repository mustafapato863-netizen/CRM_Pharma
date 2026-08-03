import type { InventoryCountStatus, TrackingMode } from "@prisma/client";

export type StockCountLineInput = {
  itemId: string;
  countedQty: number;
  lotNumber?: string;
  expiryDate?: string;
  notes?: string;
};

export type CreateStockCountInput = {
  warehouseId: string;
  countDate?: string;
  notes?: string;
  lines: StockCountLineInput[];
};

export type StockCountWorkspaceItem = {
  id: string;
  code: string;
  name: string;
  unit: string | null;
  trackingMode: TrackingMode;
  expectedQty: string;
  lots: Array<{
    lotNumber: string;
    expectedQty: string;
    expiryDate: string | null;
  }>;
};

export type StockCountWorkspaceRow = {
  id: string;
  countNo: string;
  status: InventoryCountStatus;
  countDate: string;
  warehouseName: string;
  notes: string | null;
  lineCount: number;
  varianceTotal: string;
  lines: Array<{
    id: string;
    itemId: string;
    itemName: string;
    itemCode: string;
    lotNumber: string | null;
    expectedQty: string;
    countedQty: string;
    varianceQty: string;
  }>;
};
