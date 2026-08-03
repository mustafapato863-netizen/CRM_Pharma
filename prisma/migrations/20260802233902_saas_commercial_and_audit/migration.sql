-- CreateEnum
CREATE TYPE "SaaSPlan" AS ENUM ('STARTER', 'GROWTH', 'ADVANCED');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIALING', 'ACTIVE', 'GRACE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "UsageMetric" AS ENUM ('USERS', 'BRANCHES', 'WAREHOUSES', 'ITEMS', 'PRODUCTION_ORDERS', 'STORAGE_MB');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isPlatformAdmin" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "TenantSubscription" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "plan" "SaaSPlan" NOT NULL DEFAULT 'STARTER',
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'TRIALING',
    "trialEndsAt" TIMESTAMP(3),
    "currentPeriodStart" TIMESTAMP(3),
    "currentPeriodEnd" TIMESTAMP(3),
    "provider" VARCHAR(32),
    "providerCustomerId" VARCHAR(255),
    "providerSubscriptionId" VARCHAR(255),
    "suspendedAt" TIMESTAMP(3),
    "suspensionReason" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TenantSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TenantUsageEvent" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "metric" "UsageMetric" NOT NULL,
    "quantity" DECIMAL(18,3) NOT NULL,
    "eventType" VARCHAR(80) NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TenantUsageEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TenantAuditEvent" (
    "id" UUID NOT NULL,
    "tenantId" UUID,
    "actorUserId" UUID,
    "action" VARCHAR(100) NOT NULL,
    "resourceType" VARCHAR(80) NOT NULL,
    "resourceId" VARCHAR(255),
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TenantAuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TenantSubscription_tenantId_key" ON "TenantSubscription"("tenantId");

-- CreateIndex
CREATE INDEX "TenantSubscription_status_trialEndsAt_idx" ON "TenantSubscription"("status", "trialEndsAt");

-- CreateIndex
CREATE INDEX "TenantSubscription_plan_idx" ON "TenantSubscription"("plan");

-- CreateIndex
CREATE INDEX "TenantUsageEvent_tenantId_metric_occurredAt_idx" ON "TenantUsageEvent"("tenantId", "metric", "occurredAt");

-- CreateIndex
CREATE INDEX "TenantUsageEvent_tenantId_eventType_occurredAt_idx" ON "TenantUsageEvent"("tenantId", "eventType", "occurredAt");

-- CreateIndex
CREATE INDEX "TenantAuditEvent_tenantId_createdAt_idx" ON "TenantAuditEvent"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "TenantAuditEvent_actorUserId_createdAt_idx" ON "TenantAuditEvent"("actorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "TenantAuditEvent_action_createdAt_idx" ON "TenantAuditEvent"("action", "createdAt");

-- AddForeignKey
ALTER TABLE "TenantSubscription" ADD CONSTRAINT "TenantSubscription_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TenantUsageEvent" ADD CONSTRAINT "TenantUsageEvent_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TenantAuditEvent" ADD CONSTRAINT "TenantAuditEvent_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TenantAuditEvent" ADD CONSTRAINT "TenantAuditEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
