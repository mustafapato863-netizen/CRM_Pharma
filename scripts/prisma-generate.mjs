import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const buildOnlyDatabaseUrl =
  "postgresql://dummy:dummy@localhost:5432/dummy?schema=public";
const configuredDatabaseUrl = process.env.DATABASE_URL?.trim();

const environment = configuredDatabaseUrl
  ? process.env
  : { ...process.env, DATABASE_URL: buildOnlyDatabaseUrl };

if (!configuredDatabaseUrl) {
  console.warn(
    "[prisma-generate] DATABASE_URL is not set; using a build-only placeholder."
  );
}

const prismaCli = resolve("node_modules", "prisma", "build", "index.js");
const result = spawnSync(process.execPath, [prismaCli, "generate"], {
  env: environment,
  stdio: "inherit",
});

if (result.error) {
  console.error("[prisma-generate] Failed to start Prisma:", result.error);
  process.exit(1);
}

process.exit(result.status ?? 1);
