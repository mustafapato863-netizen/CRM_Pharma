-- Phase 1 and Phase 2 foundation: tenant ownership plus generic catalog items.
-- Existing rows are assigned to one deterministic tenant so this migration is lossless.
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "IndustryProfile" AS ENUM ('PHARMACY', 'FOOD_MANUFACTURING', 'GENERAL_MANUFACTURING', 'WHOLESALE', 'RETAIL', 'RESTAURANT', 'GENERAL');
CREATE TYPE "TenantStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'ARCHIVED');
CREATE TYPE "TenantRole" AS ENUM ('OWNER', 'ADMIN', 'MANAGER', 'OPERATOR', 'VIEWER');
CREATE TYPE "MembershipStatus" AS ENUM ('ACTIVE', 'INVITED', 'SUSPENDED');
CREATE TYPE "ItemKind" AS ENUM ('RAW_MATERIAL', 'SEMI_FINISHED_GOOD', 'FINISHED_GOOD', 'CONSUMABLE', 'SPARE_PART', 'SERVICE', 'MEDICINE');
CREATE TYPE "TrackingMode" AS ENUM ('NONE', 'LOT', 'SERIAL', 'EXPIRY');

CREATE TABLE "Tenant" (
  "id" UUID NOT NULL,
  "legalName" VARCHAR(255) NOT NULL,
  "displayName" VARCHAR(255) NOT NULL,
  "slug" VARCHAR(128) NOT NULL,
  "industryProfile" "IndustryProfile" NOT NULL DEFAULT 'GENERAL',
  "country" VARCHAR(2) NOT NULL DEFAULT 'EG',
  "currency" VARCHAR(3) NOT NULL DEFAULT 'EGP',
  "timezone" VARCHAR(64) NOT NULL DEFAULT 'Africa/Cairo',
  "defaultLocale" VARCHAR(8) NOT NULL DEFAULT 'en',
  "status" "TenantStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Branch" (
  "id" UUID NOT NULL,
  "tenantId" UUID NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "code" VARCHAR(64) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Branch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TenantMembership" (
  "id" UUID NOT NULL,
  "tenantId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "branchId" UUID,
  "role" "TenantRole" NOT NULL DEFAULT 'OPERATOR',
  "status" "MembershipStatus" NOT NULL DEFAULT 'ACTIVE',
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TenantMembership_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Tenant_slug_key" ON "Tenant"("slug");
CREATE INDEX "Tenant_status_idx" ON "Tenant"("status");
CREATE INDEX "Tenant_industryProfile_idx" ON "Tenant"("industryProfile");
CREATE UNIQUE INDEX "Branch_tenantId_code_key" ON "Branch"("tenantId", "code");
CREATE INDEX "Branch_tenantId_isActive_idx" ON "Branch"("tenantId", "isActive");
CREATE UNIQUE INDEX "TenantMembership_tenantId_userId_key" ON "TenantMembership"("tenantId", "userId");
CREATE INDEX "TenantMembership_userId_status_idx" ON "TenantMembership"("userId", "status");
CREATE INDEX "TenantMembership_tenantId_status_idx" ON "TenantMembership"("tenantId", "status");

INSERT INTO "Tenant" ("id", "legalName", "displayName", "slug", "industryProfile", "updatedAt")
VALUES ('00000000-0000-0000-0000-000000000001', 'Pharmacy CRM', 'Pharmacy CRM', 'default-pharmacy', 'PHARMACY', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Branch" ("id", "tenantId", "name", "code", "updatedAt")
VALUES ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Main Branch', 'MAIN', CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "TenantMembership" ("id", "tenantId", "userId", "branchId", "role", "status", "isDefault", "updatedAt")
SELECT gen_random_uuid(), '00000000-0000-0000-0000-000000000001', u."id", '00000000-0000-0000-0000-000000000002',
       CASE WHEN COALESCE((u."permissions" ->> 'users')::boolean, false)
                  AND COALESCE((u."permissions" ->> 'settings')::boolean, false)
            THEN 'OWNER'::"TenantRole" ELSE 'OPERATOR'::"TenantRole" END,
       'ACTIVE'::"MembershipStatus", true, CURRENT_TIMESTAMP
FROM "User" u
ON CONFLICT ("tenantId", "userId") DO NOTHING;

ALTER TABLE "Product" ADD COLUMN "tenantId" UUID;
ALTER TABLE "Batch" ADD COLUMN "tenantId" UUID;
ALTER TABLE "parties" ADD COLUMN "tenantId" UUID;
ALTER TABLE "StockMovement" ADD COLUMN "tenantId" UUID;
ALTER TABLE "LedgerEntry" ADD COLUMN "tenantId" UUID;
ALTER TABLE "BackupLog" ADD COLUMN "tenantId" UUID;
ALTER TABLE "Invoice" ADD COLUMN "tenantId" UUID;
ALTER TABLE "InvoiceLine" ADD COLUMN "tenantId" UUID;
ALTER TABLE "AssistantQuestion" ADD COLUMN "tenantId" UUID;
ALTER TABLE "AssistantKnowledgeArticle" ADD COLUMN "tenantId" UUID;
ALTER TABLE "AssistantFeedback" ADD COLUMN "tenantId" UUID;

UPDATE "Product" SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE "Batch" SET "tenantId" = p."tenantId" FROM "Product" p WHERE "Batch"."productId" = p."id" AND "Batch"."tenantId" IS NULL;
UPDATE "parties" SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE "StockMovement" SET "tenantId" = p."tenantId" FROM "Product" p WHERE "StockMovement"."productId" = p."id" AND "StockMovement"."tenantId" IS NULL;
UPDATE "LedgerEntry" SET "tenantId" = p."tenantId" FROM "parties" p WHERE "LedgerEntry"."partyId" = p."id" AND "LedgerEntry"."tenantId" IS NULL;
UPDATE "BackupLog" SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE "Invoice" SET "tenantId" = p."tenantId" FROM "parties" p WHERE "Invoice"."partyId" = p."id" AND "Invoice"."tenantId" IS NULL;
UPDATE "InvoiceLine" SET "tenantId" = i."tenantId" FROM "Invoice" i WHERE "InvoiceLine"."invoiceId" = i."id" AND "InvoiceLine"."tenantId" IS NULL;
UPDATE "AssistantQuestion" SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE "AssistantKnowledgeArticle" SET "tenantId" = '00000000-0000-0000-0000-000000000001' WHERE "tenantId" IS NULL;
UPDATE "AssistantFeedback" SET "tenantId" = q."tenantId" FROM "AssistantQuestion" q WHERE "AssistantFeedback"."questionId" = q."id" AND "AssistantFeedback"."tenantId" IS NULL;

ALTER TABLE "Product" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "Batch" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "parties" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "StockMovement" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "LedgerEntry" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "BackupLog" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "Invoice" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "InvoiceLine" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "AssistantQuestion" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "AssistantKnowledgeArticle" ALTER COLUMN "tenantId" SET NOT NULL;
ALTER TABLE "AssistantFeedback" ALTER COLUMN "tenantId" SET NOT NULL;

DROP INDEX IF EXISTS "Product_code_key";
DROP INDEX IF EXISTS "Batch_productId_batchNumber_key";
DROP INDEX IF EXISTS "parties_code_key";
DROP INDEX IF EXISTS "parties_type_searchName_key";
DROP INDEX IF EXISTS "Invoice_invoiceNumber_key";
DROP INDEX IF EXISTS "AssistantQuestion_normalizedText_language_key";
DROP INDEX IF EXISTS "AssistantKnowledgeArticle_slug_key";

CREATE UNIQUE INDEX "Product_tenantId_code_key" ON "Product"("tenantId", "code");
CREATE UNIQUE INDEX "Batch_tenantId_productId_batchNumber_key" ON "Batch"("tenantId", "productId", "batchNumber");
CREATE UNIQUE INDEX "parties_tenantId_code_key" ON "parties"("tenantId", "code");
CREATE UNIQUE INDEX "parties_tenantId_type_searchName_key" ON "parties"("tenantId", "type", "searchName");
CREATE UNIQUE INDEX "Invoice_tenantId_invoiceNumber_key" ON "Invoice"("tenantId", "invoiceNumber");
CREATE UNIQUE INDEX "AssistantQuestion_tenantId_normalizedText_language_key" ON "AssistantQuestion"("tenantId", "normalizedText", "language");
CREATE UNIQUE INDEX "AssistantKnowledgeArticle_tenantId_slug_key" ON "AssistantKnowledgeArticle"("tenantId", "slug");

CREATE INDEX "Product_tenantId_searchName_idx" ON "Product"("tenantId", "searchName");
CREATE INDEX "Product_tenantId_isActive_idx" ON "Product"("tenantId", "isActive");
CREATE INDEX "Batch_tenantId_expiryDate_idx" ON "Batch"("tenantId", "expiryDate");
CREATE INDEX "parties_tenantId_searchName_idx" ON "parties"("tenantId", "searchName");
CREATE INDEX "StockMovement_tenantId_movementAt_idx" ON "StockMovement"("tenantId", "movementAt");
CREATE INDEX "LedgerEntry_tenantId_status_idx" ON "LedgerEntry"("tenantId", "status");
CREATE INDEX "BackupLog_tenantId_createdAt_idx" ON "BackupLog"("tenantId", "createdAt");
CREATE INDEX "Invoice_tenantId_invoiceDate_idx" ON "Invoice"("tenantId", "invoiceDate");
CREATE INDEX "InvoiceLine_tenantId_invoiceId_idx" ON "InvoiceLine"("tenantId", "invoiceId");
CREATE INDEX "AssistantQuestion_tenantId_status_lastSeenAt_idx" ON "AssistantQuestion"("tenantId", "status", "lastSeenAt");
CREATE INDEX "AssistantKnowledgeArticle_tenantId_isActive_updatedAt_idx" ON "AssistantKnowledgeArticle"("tenantId", "isActive", "updatedAt");
CREATE INDEX "AssistantFeedback_tenantId_createdAt_idx" ON "AssistantFeedback"("tenantId", "createdAt");

CREATE TABLE "ItemCategory" (
  "id" UUID NOT NULL,
  "tenantId" UUID NOT NULL,
  "name" VARCHAR(128) NOT NULL,
  "slug" VARCHAR(128) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ItemCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UnitOfMeasure" (
  "id" UUID NOT NULL,
  "tenantId" UUID NOT NULL,
  "code" VARCHAR(32) NOT NULL,
  "name" VARCHAR(128) NOT NULL,
  "symbol" VARCHAR(32),
  "conversionToBase" DECIMAL(18,6) NOT NULL DEFAULT 1,
  "isBase" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "UnitOfMeasure_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Item" (
  "id" UUID NOT NULL,
  "tenantId" UUID NOT NULL,
  "legacyProductId" UUID,
  "code" VARCHAR(64) NOT NULL,
  "name" VARCHAR(255) NOT NULL,
  "searchName" VARCHAR(255) NOT NULL,
  "kind" "ItemKind" NOT NULL DEFAULT 'FINISHED_GOOD',
  "trackingMode" "TrackingMode" NOT NULL DEFAULT 'NONE',
  "unit" VARCHAR(64),
  "categoryId" UUID,
  "unitOfMeasureId" UUID,
  "isPurchasable" BOOLEAN NOT NULL DEFAULT true,
  "isSellable" BOOLEAN NOT NULL DEFAULT true,
  "isManufacturable" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Item_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Item_legacyProductId_key" ON "Item"("legacyProductId");
CREATE UNIQUE INDEX "Item_tenantId_code_key" ON "Item"("tenantId", "code");
CREATE UNIQUE INDEX "ItemCategory_tenantId_slug_key" ON "ItemCategory"("tenantId", "slug");
CREATE UNIQUE INDEX "UnitOfMeasure_tenantId_code_key" ON "UnitOfMeasure"("tenantId", "code");
CREATE INDEX "Item_tenantId_kind_isActive_idx" ON "Item"("tenantId", "kind", "isActive");
CREATE INDEX "Item_tenantId_searchName_idx" ON "Item"("tenantId", "searchName");
CREATE INDEX "ItemCategory_tenantId_isActive_idx" ON "ItemCategory"("tenantId", "isActive");
CREATE INDEX "UnitOfMeasure_tenantId_name_idx" ON "UnitOfMeasure"("tenantId", "name");

INSERT INTO "Item" ("id", "tenantId", "legacyProductId", "code", "name", "searchName", "kind", "trackingMode", "unit", "isManufacturable", "createdAt", "updatedAt")
SELECT gen_random_uuid(), p."tenantId", p."id", p."code", p."name", p."searchName",
       CASE WHEN p."type" = 'MEDICINE' THEN 'MEDICINE'::"ItemKind" ELSE 'FINISHED_GOOD'::"ItemKind" END,
       CASE WHEN p."type" = 'MEDICINE' THEN 'EXPIRY'::"TrackingMode" ELSE 'LOT'::"TrackingMode" END,
       p."unit", false, p."createdAt", p."updatedAt"
FROM "Product" p
ON CONFLICT ("legacyProductId") DO NOTHING;

ALTER TABLE "Branch" ADD CONSTRAINT "Branch_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TenantMembership" ADD CONSTRAINT "TenantMembership_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TenantMembership" ADD CONSTRAINT "TenantMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TenantMembership" ADD CONSTRAINT "TenantMembership_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Product" ADD CONSTRAINT "Product_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "parties" ADD CONSTRAINT "parties_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "BackupLog" ADD CONSTRAINT "BackupLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "InvoiceLine" ADD CONSTRAINT "InvoiceLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "AssistantQuestion" ADD CONSTRAINT "AssistantQuestion_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AssistantKnowledgeArticle" ADD CONSTRAINT "AssistantKnowledgeArticle_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AssistantFeedback" ADD CONSTRAINT "AssistantFeedback_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ItemCategory" ADD CONSTRAINT "ItemCategory_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UnitOfMeasure" ADD CONSTRAINT "UnitOfMeasure_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Item" ADD CONSTRAINT "Item_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Item" ADD CONSTRAINT "Item_legacyProductId_fkey" FOREIGN KEY ("legacyProductId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Item" ADD CONSTRAINT "Item_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ItemCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Item" ADD CONSTRAINT "Item_unitOfMeasureId_fkey" FOREIGN KEY ("unitOfMeasureId") REFERENCES "UnitOfMeasure"("id") ON DELETE SET NULL ON UPDATE CASCADE;
