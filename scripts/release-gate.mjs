import "dotenv/config";
import { existsSync } from "node:fs";

const strict = process.argv.includes("--strict");
const checks = [
  { name: "DATABASE_URL is configured", passed: Boolean(process.env.DATABASE_URL) },
  { name: "AUTH_SECRET or NEXTAUTH_SECRET is configured", passed: Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET) },
  { name: "Migration directory exists", passed: existsSync("prisma/migrations") },
  { name: "Release readiness document exists", passed: existsSync("docs/release-readiness.md") },
  { name: "Backup restore drill evidence", passed: process.env.RELEASE_BACKUP_RESTORE_VERIFIED === "true" },
  { name: "Security review evidence", passed: process.env.RELEASE_SECURITY_REVIEW === "passed" },
  { name: "Load test evidence", passed: process.env.RELEASE_LOAD_TEST === "passed" },
];

for (const check of checks) console.log(`${check.passed ? "PASS" : "PENDING"}  ${check.name}`);

const pending = checks.filter((check) => !check.passed);
if (strict && pending.length) {
  console.error(`Release gate blocked by ${pending.length} pending check(s).`);
  process.exit(1);
}

console.log(strict ? "Strict release gate passed." : `Development release gate completed with ${pending.length} pending operational check(s).`);
