import "dotenv/config";
import { existsSync, readFileSync } from "node:fs";

const strict = process.argv.includes("--strict");

function readEvidence(path) {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

function passedArtifact(path, predicate = (artifact) => artifact?.status === "passed") {
  const artifact = readEvidence(path);
  return Boolean(artifact && predicate(artifact));
}

const routeGeometry = readEvidence("audit/release/route-geometry.json");
const lighthouse = readEvidence("audit/release/lighthouse.json");
const checks = [
  { name: "DATABASE_URL is configured", passed: Boolean(process.env.DATABASE_URL) },
  { name: "AUTH_SECRET or NEXTAUTH_SECRET is configured", passed: Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET) },
  { name: "Migration directory exists", passed: existsSync("prisma/migrations") },
  { name: "Release readiness document exists", passed: existsSync("docs/release-readiness.md") },
  { name: "Backup restore drill evidence", passed: passedArtifact("audit/release/backup-restore.json", (artifact) => artifact.status === "passed" && artifact.isolatedDatabaseDropped === true && artifact.checksumMatches === true && artifact.metricsMatch === true) },
  { name: "Security review evidence", passed: passedArtifact("audit/release/security-review.json") },
  { name: "Load test evidence", passed: passedArtifact("audit/release/load-test.json", (artifact) => artifact.status === "passed" && artifact.routePageLoads?.errorRate === 0 && artifact.assistantLocalQueries?.errorRate === 0 && artifact.healthChecks?.databaseAvailability === true) },
  { name: "Dependency audit evidence", passed: passedArtifact("audit/release/dependency-audit.json", (artifact) => artifact.status === "passed" && artifact.high === 0 && artifact.critical === 0) },
  { name: "Bundle budget evidence", passed: passedArtifact("audit/release/bundle-analysis.json", (artifact) => artifact.status === "passed" && artifact.sharedFirstLoadKb <= artifact.strictSharedTargetKb && artifact.routeBudgetsPassed === true) },
  { name: "Lighthouse median evidence", passed: passedArtifact("audit/release/lighthouse.json", (artifact) => artifact.status === "passed" && artifact.median?.mobile?.runs === 3 && artifact.median?.desktop?.runs === 3) },
  { name: "Authenticated route geometry and axe evidence", passed: Boolean(routeGeometry && routeGeometry.geometryIssues?.length === 0 && routeGeometry.axe?.every((entry) => entry.violations?.length === 0)) },
];

for (const check of checks) console.log(`${check.passed ? "PASS" : "PENDING"}  ${check.name}`);

const pending = checks.filter((check) => !check.passed);
if (strict && pending.length) {
  console.error(`Release gate blocked by ${pending.length} pending check(s).`);
  process.exit(1);
}

console.log(strict ? "Strict release gate passed." : `Development release gate completed with ${pending.length} pending operational check(s).`);
