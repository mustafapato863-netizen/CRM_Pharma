"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireTenantPermission } from "@/lib/tenant-context";
import { recordAuditEvent } from "@/core/saas/service";

function serialize(value: unknown) {
  return JSON.parse(JSON.stringify(value, (_, nested) => typeof nested === "bigint" ? nested.toString() : nested));
}

export async function exportTenantBackupAction(input: { appName: string; version: string }) {
  const { tenantId, userId } = await requireTenantPermission("backupExport");
  try {
    const [tenant, branches, memberships, products, batches, parties, stockMovements, ledgerEntries, invoices, invoiceLines, categories, units, items, warehouses, documents, documentLines, movements, counts, countLines, payments, boms, bomLines, productionOrders, consumptions, qualityChecks, modules, setupProgress, commercialOrders, commercialOrderLines, assistantQuestions, assistantArticles] = await Promise.all([
      prisma.tenant.findUnique({ where: { id: tenantId } }),
      prisma.branch.findMany({ where: { tenantId } }),
      prisma.tenantMembership.findMany({ where: { tenantId }, select: { id: true, userId: true, branchId: true, role: true, status: true, isDefault: true, createdAt: true } }),
      prisma.product.findMany({ where: { tenantId } }),
      prisma.batch.findMany({ where: { tenantId } }),
      prisma.party.findMany({ where: { tenantId } }),
      prisma.stockMovement.findMany({ where: { tenantId } }),
      prisma.ledgerEntry.findMany({ where: { tenantId } }),
      prisma.invoice.findMany({ where: { tenantId } }),
      prisma.invoiceLine.findMany({ where: { tenantId } }),
      prisma.itemCategory.findMany({ where: { tenantId } }),
      prisma.unitOfMeasure.findMany({ where: { tenantId } }),
      prisma.item.findMany({ where: { tenantId } }),
      prisma.warehouse.findMany({ where: { tenantId } }),
      prisma.inventoryDocument.findMany({ where: { tenantId } }),
      prisma.inventoryDocumentLine.findMany({ where: { tenantId } }),
      prisma.inventoryMovement.findMany({ where: { tenantId } }),
      prisma.inventoryCount.findMany({ where: { tenantId } }),
      prisma.inventoryCountLine.findMany({ where: { tenantId } }),
      prisma.paymentRecord.findMany({ where: { tenantId } }),
      prisma.billOfMaterial.findMany({ where: { tenantId } }),
      prisma.billOfMaterialLine.findMany({ where: { tenantId } }),
      prisma.productionOrder.findMany({ where: { tenantId } }),
      prisma.productionConsumption.findMany({ where: { tenantId } }),
      prisma.productionQualityCheck.findMany({ where: { tenantId } }),
      prisma.tenantModule.findMany({ where: { tenantId } }),
      prisma.tenantSetupProgress.findUnique({ where: { tenantId } }),
      prisma.commercialOrder.findMany({ where: { tenantId } }),
      prisma.commercialOrderLine.findMany({ where: { tenantId } }),
      prisma.assistantQuestion.findMany({ where: { tenantId } }),
      prisma.assistantKnowledgeArticle.findMany({ where: { tenantId } }),
    ]);
    if (!tenant) return { success: false, error: "Tenant not found." } as const;

    const snapshot = serialize({
      schemaVersion: "2026.08.saas.1",
      exportedAt: new Date().toISOString(),
      appName: input.appName,
      version: input.version,
      tenant,
      branches,
      memberships,
      products,
      batches,
      parties,
      stockMovements,
      ledgerEntries,
      invoices,
      invoiceLines,
      categories,
      units,
      items,
      warehouses,
      documents,
      documentLines,
      movements,
      counts,
      countLines,
      payments,
      boms,
      bomLines,
      productionOrders,
      consumptions,
      qualityChecks,
      modules,
      setupProgress,
      commercialOrders,
      commercialOrderLines,
      assistantQuestions,
      assistantArticles,
    });
    const payload = JSON.stringify(snapshot, null, 2);
    const checksum = createHash("sha256").update(payload).digest("hex");
    const fileName = `${input.appName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-tenant-backup-${Date.now()}.json`;
    await prisma.backupLog.create({ data: { tenantId, userId, status: "COMPLETED", fileName, fileSize: BigInt(Buffer.byteLength(payload)), checksum, notes: "Server-generated tenant-scoped snapshot." } });
    await recordAuditEvent({ tenantId, actorUserId: userId, action: "BACKUP_EXPORTED", resourceType: "Tenant", resourceId: tenantId, metadata: { fileName, checksum } });
    revalidatePath("/backup");
    return { success: true, data: { fileName, payload, checksum } } as const;
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Backup export failed." } as const;
  }
}

export async function validateTenantBackupAction(input: { payload: string }) {
  await requireTenantPermission("backupExport");
  try {
    const snapshot = JSON.parse(input.payload) as { schemaVersion?: string; tenant?: { id?: string } };
    if (!snapshot.schemaVersion || !snapshot.tenant?.id) return { success: false, error: "This file is not a supported tenant backup." } as const;
    return { success: true, schemaVersion: snapshot.schemaVersion } as const;
  } catch {
    return { success: false, error: "The selected file is not valid JSON." } as const;
  }
}
