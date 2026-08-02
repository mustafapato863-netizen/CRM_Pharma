import "dotenv/config";
import { randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import pg from "pg";

const username = process.env.E2E_USERNAME ?? "admin";
const email = process.env.E2E_EMAIL ?? "admin@pharmacy.com";
const password = process.env.E2E_PASSWORD ?? "admin123";
const permissions = {
  dashboard: true,
  products: true,
  productsCreate: true,
  productsEdit: true,
  batchView: true,
  batchCreate: true,
  batchEdit: true,
  batchDelete: true,
  stock: true,
  parties: true,
  partiesView: true,
  partiesCreate: true,
  partiesEdit: true,
  partiesDelete: true,
  partiesExport: true,
  stockInView: true,
  stockInCreate: true,
  stockOutView: true,
  stockOutCreate: true,
  ledger: true,
  reports: true,
  expiryAlerts: true,
  users: true,
  settings: true,
};

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });

try {
  await client.connect();
  const passwordHash = await bcrypt.hash(password, 10);

  await client.query(
    `
      INSERT INTO "User" (
        "id", "name", "email", "passwordHash", "permissions", "isActive", "createdAt", "updatedAt"
      )
      VALUES ($1, $2, $3, $4, $5::jsonb, true, NOW(), NOW())
      ON CONFLICT ("email") DO UPDATE SET
        "name" = EXCLUDED."name",
        "passwordHash" = EXCLUDED."passwordHash",
        "permissions" = EXCLUDED."permissions",
        "isActive" = true,
        "updatedAt" = NOW()
    `,
    [randomUUID(), username, email, passwordHash, JSON.stringify(permissions)],
  );

  console.log(`E2E user is ready: ${username}`);
} finally {
  await client.end();
}
