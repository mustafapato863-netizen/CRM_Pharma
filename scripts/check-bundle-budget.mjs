import { readFile } from "node:fs/promises";

const reportPath = process.argv[2] ?? "docs/01_PROJECT/route-sizes.json";
const report = JSON.parse(await readFile(reportPath, "utf8"));
const failures = [];

if (report.sharedFirstLoadKb > 110) {
  failures.push(`Shared First Load JS is ${report.sharedFirstLoadKb} kB; budget is 110 kB.`);
}

const routeBudgets = {
  "/dashboard": 193,
  "/products": 400,
  "/batches": 402,
  "/parties": 398,
  "/ledger": 406,
  "/reports": 227,
};

for (const [route, budget] of Object.entries(routeBudgets)) {
  const actual = report.routes?.[route];
  if (typeof actual !== "number") {
    failures.push(`${route} is missing from the bundle report.`);
  } else if (actual > budget) {
    failures.push(`${route} is ${actual} kB; budget is ${budget} kB.`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(`Bundle budgets passed for ${reportPath}.`);
