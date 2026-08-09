import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const command = "npm audit --omit=dev --audit-level=high --json";
const result = process.platform === "win32"
  ? spawnSync(process.env.ComSpec ?? "cmd.exe", ["/d", "/s", "/c", command], { encoding: "utf8", windowsHide: true })
  : spawnSync("npm", ["audit", "--omit=dev", "--audit-level=high", "--json"], { encoding: "utf8" });
const reportOutput = result.stdout || "";

let report;
try {
  report = JSON.parse(reportOutput || "{}");
} catch {
  report = { metadata: { vulnerabilities: {} }, parseError: true, rawOutput: reportOutput.slice(0, 1000) };
}

const vulnerabilities = report.metadata?.vulnerabilities ?? {};
const artifact = {
  status: !report.parseError && !result.error && (vulnerabilities.high ?? 0) === 0 && (vulnerabilities.critical ?? 0) === 0 ? "passed" : "failed",
  generatedAt: new Date().toISOString(),
  command: "npm audit --omit=dev --audit-level=high --json",
  info: vulnerabilities.info ?? 0,
  low: vulnerabilities.low ?? 0,
  moderate: vulnerabilities.moderate ?? 0,
  high: vulnerabilities.high ?? 0,
  critical: vulnerabilities.critical ?? 0,
  total: vulnerabilities.total ?? 0,
  advisories: Object.values(report.vulnerabilities ?? {}).map((advisory) => ({
    name: advisory.name,
    severity: advisory.severity,
    fixAvailable: advisory.fixAvailable,
  })),
};

await mkdir("audit/release", { recursive: true });
await writeFile("audit/release/dependency-audit.json", `${JSON.stringify(artifact, null, 2)}\n`, "utf8");
console.log(JSON.stringify(artifact, null, 2));
if (artifact.status !== "passed") process.exitCode = 1;
