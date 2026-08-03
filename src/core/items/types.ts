import type { ItemKind, TrackingMode } from "@prisma/client";

export type CreateCoreItemInput = {
  name: string;
  code?: string;
  kind: ItemKind;
  trackingMode?: TrackingMode;
  unit?: string;
  categoryId?: string | null;
  unitOfMeasureId?: string | null;
  isPurchasable?: boolean;
  isSellable?: boolean;
  isManufacturable?: boolean;
};

export type CoreItemRow = {
  id: string;
  code: string;
  name: string;
  searchName: string;
  kind: ItemKind;
  trackingMode: TrackingMode;
  unit: string | null;
  isPurchasable: boolean;
  isSellable: boolean;
  isManufacturable: boolean;
  isActive: boolean;
  categoryName: string | null;
  unitOfMeasureName: string | null;
  legacyProductId: string | null;
};
