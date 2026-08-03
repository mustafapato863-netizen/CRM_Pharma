-- CreateEnum
CREATE TYPE "CommercialOrderType" AS ENUM ('PURCHASE', 'SALES');

-- CreateEnum
CREATE TYPE "CommercialOrderStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'PARTIALLY_FULFILLED', 'COMPLETED', 'CANCELLED');

-- AlterTable
ALTER TABLE "InventoryDocument" ADD COLUMN     "commercialOrderId" UUID;

-- CreateTable
CREATE TABLE "CommercialOrder" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "orderNo" VARCHAR(64) NOT NULL,
    "type" "CommercialOrderType" NOT NULL,
    "status" "CommercialOrderStatus" NOT NULL DEFAULT 'DRAFT',
    "warehouseId" UUID NOT NULL,
    "partyId" UUID NOT NULL,
    "orderDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expectedDate" TIMESTAMP(3),
    "reference" VARCHAR(255),
    "notes" TEXT,
    "createdById" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommercialOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialOrderLine" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "itemId" UUID NOT NULL,
    "orderedQty" DECIMAL(18,3) NOT NULL,
    "fulfilledQty" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "unit" VARCHAR(64),
    "unitPrice" DECIMAL(18,2),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommercialOrderLine_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CommercialOrder_tenantId_type_status_orderDate_idx" ON "CommercialOrder"("tenantId", "type", "status", "orderDate");

-- CreateIndex
CREATE INDEX "CommercialOrder_partyId_orderDate_idx" ON "CommercialOrder"("partyId", "orderDate");

-- CreateIndex
CREATE INDEX "CommercialOrder_warehouseId_orderDate_idx" ON "CommercialOrder"("warehouseId", "orderDate");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialOrder_tenantId_orderNo_key" ON "CommercialOrder"("tenantId", "orderNo");

-- CreateIndex
CREATE INDEX "CommercialOrderLine_tenantId_orderId_idx" ON "CommercialOrderLine"("tenantId", "orderId");

-- CreateIndex
CREATE INDEX "CommercialOrderLine_tenantId_itemId_idx" ON "CommercialOrderLine"("tenantId", "itemId");

-- CreateIndex
CREATE INDEX "InventoryDocument_commercialOrderId_idx" ON "InventoryDocument"("commercialOrderId");

-- AddForeignKey
ALTER TABLE "InventoryDocument" ADD CONSTRAINT "InventoryDocument_commercialOrderId_fkey" FOREIGN KEY ("commercialOrderId") REFERENCES "CommercialOrder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialOrder" ADD CONSTRAINT "CommercialOrder_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialOrder" ADD CONSTRAINT "CommercialOrder_warehouseId_fkey" FOREIGN KEY ("warehouseId") REFERENCES "Warehouse"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialOrder" ADD CONSTRAINT "CommercialOrder_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "parties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialOrder" ADD CONSTRAINT "CommercialOrder_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialOrderLine" ADD CONSTRAINT "CommercialOrderLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialOrderLine" ADD CONSTRAINT "CommercialOrderLine_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "CommercialOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialOrderLine" ADD CONSTRAINT "CommercialOrderLine_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
