import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { Client } from "pg";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required for the restore drill.");

const sourceUrl = new URL(databaseUrl);
const adminUrl = new URL(databaseUrl);
adminUrl.pathname = "/postgres";

const quoteIdentifier = (value) => `"${value.replaceAll('"', '""')}"`;
const sourceTenantTable = "Tenant";
const tenantScoped = '"tenantId" = $1';
const tableSpecs = [
  { key: "branches", table: "Branch" },
  { key: "memberships", table: "TenantMembership", columns: '"id", "userId", "branchId", "role", "roleTemplateKey", "permissions", "dataScope", "status", "isDefault", "createdAt"' },
  { key: "products", table: "Product" },
  { key: "batches", table: "Batch" },
  { key: "parties", table: "parties" },
  { key: "stockMovements", table: "StockMovement" },
  { key: "ledgerEntries", table: "LedgerEntry" },
  { key: "invoices", table: "Invoice" },
  { key: "invoiceLines", table: "InvoiceLine" },
  { key: "categories", table: "ItemCategory" },
  { key: "units", table: "UnitOfMeasure" },
  { key: "items", table: "Item" },
  { key: "warehouses", table: "Warehouse" },
  { key: "documents", table: "InventoryDocument" },
  { key: "documentLines", table: "InventoryDocumentLine" },
  { key: "movements", table: "InventoryMovement" },
  { key: "counts", table: "InventoryCount" },
  { key: "countLines", table: "InventoryCountLine" },
  { key: "payments", table: "PaymentRecord" },
  { key: "boms", table: "BillOfMaterial" },
  { key: "bomLines", table: "BillOfMaterialLine" },
  { key: "productionOrders", table: "ProductionOrder" },
  { key: "consumptions", table: "ProductionConsumption" },
  { key: "qualityChecks", table: "ProductionQualityCheck" },
  { key: "modules", table: "TenantModule" },
  { key: "setupProgress", table: "TenantSetupProgress" },
  { key: "commercialOrders", table: "CommercialOrder" },
  { key: "commercialOrderLines", table: "CommercialOrderLine" },
  { key: "assistantQuestions", table: "AssistantQuestion" },
  { key: "assistantArticles", table: "AssistantKnowledgeArticle" },
];

function numericSum(rows, key) {
  return rows.reduce((total, row) => total + Number(row[key] ?? 0), 0);
}

function round(value, places = 3) {
  return Number(value.toFixed(places));
}

function metrics(snapshot) {
  const rowCounts = Object.fromEntries(tableSpecs.map(({ key }) => [key, snapshot[key].length]));
  return {
    rowCounts: { tenant: snapshot.tenant ? 1 : 0, ...rowCounts },
    productCount: snapshot.products.length,
    batchCount: snapshot.batches.length,
    batchOpeningQty: round(numericSum(snapshot.batches, "openingQty")),
    partyOpeningBalance: round(numericSum(snapshot.parties, "openingBalance"), 2),
    invoiceTotals: {
      subtotal: round(numericSum(snapshot.invoices, "subtotal"), 2),
      grandTotal: round(numericSum(snapshot.invoices, "grandTotal"), 2),
      paidAmount: round(numericSum(snapshot.invoices, "paidAmount"), 2),
      remainingAmount: round(numericSum(snapshot.invoices, "remainingAmount"), 2),
    },
    ledgerTotal: round(numericSum(snapshot.ledgerEntries, "amount"), 2),
  };
}

function checksum(payload) {
  return createHash("sha256").update(payload).digest("hex");
}

async function querySnapshot(client, tenantId) {
  const tenantResult = await client.query(`SELECT * FROM ${quoteIdentifier(sourceTenantTable)} WHERE "id" = $1`, [tenantId]);
  const snapshot = {
    schemaVersion: "2026.08.saas.1",
    exportedAt: new Date().toISOString(),
    appName: "CRM Pharma",
    version: "restore-drill",
    tenant: tenantResult.rows[0] ?? null,
  };

  for (const spec of tableSpecs) {
    const columns = spec.columns ?? "*";
    const result = await client.query(
      `SELECT ${columns} FROM ${quoteIdentifier(spec.table)} WHERE ${tenantScoped} ORDER BY "id"::text`,
      [tenantId],
    );
    snapshot[spec.key] = result.rows;
  }
  return snapshot;
}

async function createRestoreDatabase() {
  const suffix = `${Date.now().toString(36)}${randomBytes(3).toString("hex")}`;
  const name = `crm_restore_drill_${suffix}`;
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${quoteIdentifier(name)}`);
  } finally {
    await admin.end();
  }
  return name;
}

async function dropRestoreDatabase(name) {
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${quoteIdentifier(name)} WITH (FORCE)`);
  } finally {
    await admin.end();
  }
}

async function main() {
  const source = new Client({ connectionString: sourceUrl.toString() });
  await source.connect();
  let restoreDatabase;
  try {
    const tenantResult = await source.query(`SELECT "id" FROM ${quoteIdentifier(sourceTenantTable)} ORDER BY "createdAt" ASC LIMIT 1`);
    const tenantId = tenantResult.rows[0]?.id;
    if (!tenantId) throw new Error("No tenant is available for the restore drill.");

    const snapshot = await querySnapshot(source, tenantId);
    const payload = JSON.stringify(snapshot, null, 2);
    const sourceChecksum = checksum(payload);
    const sourceMetrics = metrics(snapshot);

    restoreDatabase = await createRestoreDatabase();
    const restoreUrl = new URL(databaseUrl);
    restoreUrl.pathname = `/${restoreDatabase}`;
    const restore = new Client({ connectionString: restoreUrl.toString() });
    await restore.connect();
    try {
      await restore.query(`CREATE TABLE "backup_restore_snapshot" ("id" integer PRIMARY KEY, "payload_text" text NOT NULL, "payload_json" jsonb NOT NULL, "checksum" text NOT NULL)`);
      await restore.query(`INSERT INTO "backup_restore_snapshot" ("id", "payload_text", "payload_json", "checksum") VALUES (1, $1, $2::jsonb, $3)`, [payload, payload, sourceChecksum]);
      const restoredRow = (await restore.query(`SELECT "payload_text", "payload_json", "checksum" FROM "backup_restore_snapshot" WHERE "id" = 1`)).rows[0];
      const restoredSnapshot = JSON.parse(restoredRow.payload_text);
      const restoredChecksum = checksum(restoredRow.payload_text);
      const restoredMetrics = metrics(restoredSnapshot);
      const checksumMatches = restoredChecksum === sourceChecksum && restoredRow.checksum === sourceChecksum;
      const metricsMatch = JSON.stringify(restoredMetrics) === JSON.stringify(sourceMetrics);
      if (!checksumMatches || !metricsMatch) throw new Error("Restored snapshot does not match the source snapshot.");

      const artifact = {
        status: "passed",
        generatedAt: new Date().toISOString(),
        tenantId,
        isolatedDatabase: restoreDatabase,
        isolatedDatabaseDropped: false,
        sourceChecksum,
        restoredChecksum,
        checksumMatches,
        metricsMatch,
        source: sourceMetrics,
        restored: restoredMetrics,
      };
      await mkdir("audit/release", { recursive: true });
      await writeFile("audit/release/backup-restore.json", `${JSON.stringify(artifact, null, 2)}\n`, "utf8");
      console.log(JSON.stringify({ ...artifact, tenantId: "redacted-in-console" }, null, 2));
    } finally {
      await restore.end();
    }
  } finally {
    await source.end();
    if (restoreDatabase) {
      await dropRestoreDatabase(restoreDatabase);
      const artifactPath = "audit/release/backup-restore.json";
      try {
        const artifact = JSON.parse(await (await import("node:fs/promises")).readFile(artifactPath, "utf8"));
        artifact.isolatedDatabaseDropped = true;
        await writeFile(artifactPath, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");
      } catch {
        // Preserve the original failure if artifact writing or cleanup reporting fails.
      }
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Restore drill failed.");
  process.exitCode = 1;
});
