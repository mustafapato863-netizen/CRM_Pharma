import { config as loadEnv } from "dotenv";
import { defineConfig, env } from "prisma/config";

// Keep local/cloud overrides aligned with Next.js: `.env.local` wins over the
// checked-in `.env` fallback for Prisma CLI commands as well.
loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
