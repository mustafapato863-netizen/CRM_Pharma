import type {
  ProductionOrderStatus,
  QualityCheckStatus,
} from "@prisma/client";

export type BomLineInput = {
  inputItemId: string;
  quantity: number;
  unit?: string;
  scrapPercent?: number;
};

export type CreateBomInput = {
  code?: string;
  name: string;
  outputItemId: string;
  notes?: string;
  lines: BomLineInput[];
  qualityChecks?: string[];
};

export type CreateProductionOrderInput = {
  bomId: string;
  warehouseId: string;
  plannedQuantity: number;
  outputLotNumber?: string;
  notes?: string;
  qualityCheckNames?: string[];
};

export type ProductionConsumptionInput = {
  itemId: string;
  quantity: number;
  unit?: string;
  lotNumber?: string;
};

export type ExecuteProductionOrderInput = {
  orderId: string;
  actualOutputQty: number;
  wasteQuantity?: number;
  outputLotNumber?: string;
  consumptions?: ProductionConsumptionInput[];
};

export type ReviewProductionOrderInput = {
  orderId: string;
  decision: "RELEASED" | "REJECTED";
  checks: Array<{
    id: string;
    status: QualityCheckStatus;
    reading?: string;
    notes?: string;
  }>;
};

export type ManufacturingBomRow = {
  id: string;
  code: string;
  name: string;
  outputItemName: string;
  lineCount: number;
  isActive: boolean;
};

export type ManufacturingOrderRow = {
  id: string;
  orderNo: string;
  status: ProductionOrderStatus;
  plannedQuantity: string;
  actualOutputQty: string;
  wasteQuantity: string;
  outputItemName: string;
  warehouseName: string;
  qualityCheckCount: number;
  qualityChecks: Array<{ id: string; name: string; status: QualityCheckStatus }>;
  createdAt: string;
};
