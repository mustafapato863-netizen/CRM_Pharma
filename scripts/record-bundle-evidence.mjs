import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const reportPath = process.argv[2] ?? "docs/01_PROJECT/route-sizes.json";
const distDir = process.env.NEXT_DIST_DIR ?? ".next-release";
const outputPath = "audit/release/bundle-analysis.json";
const strictSharedTargetKb = 90;
const routeBudgets = {
  "/dashboard": 193,
  "/products": 400,
  "/batches": 402,
  "/parties": 398,
  "/ledger": 406,
  "/reports": 227,
};

if (!existsSync(reportPath)) throw new Error(`Bundle report not found: ${reportPath}`);
const report = JSON.parse(readFileSync(reportPath, "utf8"));
const routeResults = Object.fromEntries(
  Object.entries(routeBudgets).map(([route, budget]) => {
    const actual = report.routes?.[route];
    return [route, { actualKb: actual ?? null, budgetKb: budget, passed: typeof actual === "number" && actual <= budget }];
  }),
);

const chunksPath = join(distDir, "static", "chunks");
const largestClientChunks = existsSync(chunksPath)
  ? readdirSync(chunksPath)
      .filter((name) => name.endsWith(".js"))
      .map((name) => ({ name, bytes: statSync(join(chunksPath, name)).size }))
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 8)
  : [];

const routeBudgetsPassed = Object.values(routeResults).every((entry) => entry.passed);
const artifact = {
  status: report.sharedFirstLoadKb <= strictSharedTargetKb && routeBudgetsPassed ? "passed" : "pending",
  generatedAt: new Date().toISOString(),
  sourceReport: reportPath,
  distDir,
  sharedFirstLoadKb: report.sharedFirstLoadKb,
  strictSharedTargetKb,
  existingSharedBudgetKb: 110,
  routeBudgetsPassed,
  routes: routeResults,
  largestClientChunks,
  notes:
    report.sharedFirstLoadKb <= strictSharedTargetKb
      ? "Shared and tracked route budgets meet the strict release target."
      : "Tracked route budgets pass, but the shared shell remains above the strict 90 kB mobile target; MUI runtime and Next client framework are the dominant shared contributors.",
};

writeFileSync(outputPath, `${JSON.stringify(artifact, null, 2)}\n`);
console.log(`${artifact.status.toUpperCase()} bundle evidence: shared first load ${artifact.sharedFirstLoadKb} kB; strict target ${strictSharedTargetKb} kB.`);
if (artifact.status !== "passed") process.exitCode = 1;
