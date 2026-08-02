CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "ProductType" AS ENUM ('MEDICINE', 'FARM_SUPPLY');
CREATE TYPE "PartyType" AS ENUM ('CUSTOMER', 'SUPPLIER', 'BOTH');
CREATE TYPE "StockMovementType" AS ENUM ('STOCK_IN', 'STOCK_OUT', 'RETURN', 'DAMAGED', 'ADJUSTMENT');
CREATE TYPE "LedgerEntryType" AS ENUM ('CUSTOMER_BALANCE', 'SUPPLIER_BALANCE', 'DUE_PAYMENT');
CREATE TYPE "LedgerStatus" AS ENUM ('PENDING', 'PAID', 'PARTIAL', 'OVERDUE');
CREATE TYPE "BackupStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');
CREATE TYPE "InvoiceType" AS ENUM ('PURCHASE', 'SALES');
CREATE TYPE "InvoicePaymentStatus" AS ENUM ('PAID', 'PARTIAL', 'UNPAID');

CREATE TABLE "User" (
  "id" UUID NOT NULL,
  "name" TEXT,
  "email" VARCHAR(255) NOT NULL,
  "passwordHash" VARCHAR(255) NOT NULL,
  "permissions" JSONB NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Product" (
  "id" UUID NOT NULL,
  "code" VARCHAR(64) NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "searchName" VARCHAR(255) NOT NULL,
  "type" "ProductType" NOT NULL,
  "unit" VARCHAR(64) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Batch" (
  "id" UUID NOT NULL,
  "productId" UUID NOT NULL,
  "batchNumber" VARCHAR(128) NOT NULL,
  "expiryDate" TIMESTAMP(3),
  "purchaseCost" DECIMAL(18,2),
  "openingQty" DECIMAL(18,3) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "parties" (
  "id" UUID NOT NULL,
  "code" VARCHAR(32) NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "name_en" VARCHAR(255),
  "searchName" VARCHAR(255) NOT NULL,
  "type" "PartyType" NOT NULL,
  "mobile" VARCHAR(32),
  "phone" VARCHAR(32),
  "email" VARCHAR(255),
  "address" TEXT,
  "city" VARCHAR(128),
  "tax_number" VARCHAR(128),
  "commercial_register" VARCHAR(128),
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "notes" TEXT,
  "openingBalance" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "parties_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StockMovement" (
  "id" UUID NOT NULL,
  "productId" UUID NOT NULL,
  "batchId" UUID,
  "partyId" UUID,
  "userId" UUID NOT NULL,
  "type" "StockMovementType" NOT NULL,
  "quantity" DECIMAL(18,3) NOT NULL,
  "reason" TEXT,
  "reference" TEXT,
  "movementAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LedgerEntry" (
  "id" UUID NOT NULL,
  "partyId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "type" "LedgerEntryType" NOT NULL,
  "status" "LedgerStatus" NOT NULL DEFAULT 'PENDING',
  "amount" DECIMAL(18,2) NOT NULL,
  "dueDate" TIMESTAMP(3),
  "paidAt" TIMESTAMP(3),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BackupLog" (
  "id" UUID NOT NULL,
  "userId" UUID,
  "status" "BackupStatus" NOT NULL DEFAULT 'PENDING',
  "fileName" VARCHAR(255) NOT NULL,
  "fileSize" BIGINT,
  "checksum" VARCHAR(128),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "BackupLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Invoice" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "invoiceNumber" VARCHAR(32) NOT NULL,
  "type" "InvoiceType" NOT NULL,
  "partyId" UUID NOT NULL,
  "createdById" UUID NOT NULL,
  "paymentStatus" "InvoicePaymentStatus" NOT NULL DEFAULT 'UNPAID',
  "invoiceDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reference" TEXT,
  "notes" TEXT,
  "subtotal" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "discountTotal" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "taxTotal" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "grandTotal" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "paidAmount" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "remainingAmount" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Invoice_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "InvoiceLine" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "invoiceId" UUID NOT NULL,
  "productId" UUID NOT NULL,
  "batchId" UUID,
  "expiryDate" TIMESTAMP(3),
  "unit" VARCHAR(64) NOT NULL,
  "quantity" DECIMAL(18,3) NOT NULL,
  "unitPrice" DECIMAL(18,2) NOT NULL,
  "discount" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "tax" DECIMAL(18,2) NOT NULL DEFAULT 0,
  "lineTotal" DECIMAL(18,2) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "InvoiceLine_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_isActive_idx" ON "User"("isActive");
CREATE INDEX "User_email_idx" ON "User"("email");

CREATE UNIQUE INDEX "Product_code_key" ON "Product"("code");
CREATE INDEX "Product_searchName_idx" ON "Product"("searchName");
CREATE INDEX "Product_type_idx" ON "Product"("type");
CREATE INDEX "Product_isActive_idx" ON "Product"("isActive");

CREATE INDEX "Batch_productId_idx" ON "Batch"("productId");
CREATE INDEX "Batch_expiryDate_idx" ON "Batch"("expiryDate");
CREATE UNIQUE INDEX "Batch_productId_batchNumber_key" ON "Batch"("productId", "batchNumber");

CREATE UNIQUE INDEX "parties_code_key" ON "parties"("code");
CREATE INDEX "parties_searchName_idx" ON "parties"("searchName");
CREATE INDEX "parties_code_idx" ON "parties"("code");
CREATE INDEX "parties_type_idx" ON "parties"("type");
CREATE INDEX "parties_is_active_idx" ON "parties"("is_active");
CREATE UNIQUE INDEX "parties_type_searchName_key" ON "parties"("type", "searchName");

CREATE INDEX "StockMovement_productId_idx" ON "StockMovement"("productId");
CREATE INDEX "StockMovement_batchId_idx" ON "StockMovement"("batchId");
CREATE INDEX "StockMovement_partyId_idx" ON "StockMovement"("partyId");
CREATE INDEX "StockMovement_userId_idx" ON "StockMovement"("userId");
CREATE INDEX "StockMovement_type_idx" ON "StockMovement"("type");
CREATE INDEX "StockMovement_movementAt_idx" ON "StockMovement"("movementAt");

CREATE INDEX "LedgerEntry_partyId_idx" ON "LedgerEntry"("partyId");
CREATE INDEX "LedgerEntry_userId_idx" ON "LedgerEntry"("userId");
CREATE INDEX "LedgerEntry_type_idx" ON "LedgerEntry"("type");
CREATE INDEX "LedgerEntry_status_idx" ON "LedgerEntry"("status");
CREATE INDEX "LedgerEntry_dueDate_idx" ON "LedgerEntry"("dueDate");

CREATE INDEX "BackupLog_userId_idx" ON "BackupLog"("userId");
CREATE INDEX "BackupLog_status_idx" ON "BackupLog"("status");
CREATE INDEX "BackupLog_createdAt_idx" ON "BackupLog"("createdAt");

CREATE UNIQUE INDEX "Invoice_invoiceNumber_key" ON "Invoice"("invoiceNumber");
CREATE INDEX "Invoice_partyId_idx" ON "Invoice"("partyId");
CREATE INDEX "Invoice_createdById_idx" ON "Invoice"("createdById");
CREATE INDEX "Invoice_type_idx" ON "Invoice"("type");
CREATE INDEX "Invoice_paymentStatus_idx" ON "Invoice"("paymentStatus");
CREATE INDEX "Invoice_invoiceDate_idx" ON "Invoice"("invoiceDate");

CREATE INDEX "InvoiceLine_invoiceId_idx" ON "InvoiceLine"("invoiceId");
CREATE INDEX "InvoiceLine_productId_idx" ON "InvoiceLine"("productId");
CREATE INDEX "InvoiceLine_batchId_idx" ON "InvoiceLine"("batchId");

ALTER TABLE "Batch"
  ADD CONSTRAINT "Batch_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "StockMovement"
  ADD CONSTRAINT "StockMovement_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "StockMovement_batchId_fkey"
  FOREIGN KEY ("batchId") REFERENCES "Batch"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "StockMovement_partyId_fkey"
  FOREIGN KEY ("partyId") REFERENCES "parties"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT "StockMovement_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "LedgerEntry"
  ADD CONSTRAINT "LedgerEntry_partyId_fkey"
  FOREIGN KEY ("partyId") REFERENCES "parties"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "LedgerEntry_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "BackupLog"
  ADD CONSTRAINT "BackupLog_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Invoice"
  ADD CONSTRAINT "Invoice_partyId_fkey"
  FOREIGN KEY ("partyId") REFERENCES "parties"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "Invoice_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "InvoiceLine"
  ADD CONSTRAINT "InvoiceLine_invoiceId_fkey"
  FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "InvoiceLine_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "InvoiceLine_batchId_fkey"
  FOREIGN KEY ("batchId") REFERENCES "Batch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "User" (
  "id",
  "name",
  "email",
  "passwordHash",
  "permissions",
  "isActive",
  "createdAt",
  "updatedAt"
)
VALUES (
  gen_random_uuid(),
  'Admin',
  'admin@pharmacy.com',
  '$2b$10$5/h//XdJCUaGaj.nj1Nd2.faxp1cVFvy1JLFjCLrBy9ZWUtN2HORa',
  '{
    "dashboard": true,
    "products": true,
    "batchView": true,
    "batchCreate": true,
    "batchEdit": true,
    "batchDelete": true,
    "stock": true,
    "parties": true,
    "partiesExport": true,
    "stockInView": true,
    "stockInCreate": true,
    "stockOutView": true,
    "stockOutCreate": true,
    "ledger": true,
    "reports": true,
    "expiryAlerts": true,
    "users": true,
    "settings": true
  }'::jsonb,
  true,
  now(),
  now()
);
