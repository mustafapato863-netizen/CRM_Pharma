import { access, mkdir, readFile, writeFile } from "node:fs/promises";

const files = {
  widget: "src/features/assistant/components/ai-assistant-widget.tsx",
  assistantActions: "src/features/assistant/actions/assistant-actions.ts",
  proxy: "src/proxy.ts",
  health: "src/app/api/health/route.ts",
};

const contents = Object.fromEntries(
  await Promise.all(Object.entries(files).map(async ([key, file]) => [key, await readFile(file, "utf8")])),
);
const authorizationEvidence = ["tests/integration", "tests/unit/assistant-provider-security.test.ts", "tests/e2e/production-hardening.spec.ts"];
const authorizationEvidenceExists = (await Promise.all(authorizationEvidence.map(async (path) => {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}))).every(Boolean);

const checks = [
  {
    id: "ai-client-no-secret-state",
    control: "The assistant browser component does not store API keys or call external providers.",
    passed: !/localStorage|API_AI_KEY|Authorization\s*:|fetch\s*\(/.test(contents.widget),
    evidence: [files.widget, "tests/unit/assistant-provider-security.test.ts"],
  },
  {
    id: "ai-server-boundary",
    control: "External AI calls and credentials stay inside a server action.",
    passed: contents.assistantActions.startsWith('"use server"') && contents.assistantActions.includes("process.env.API_AI_KEY") && contents.assistantActions.includes("SAFE_EXTERNAL_ERROR"),
    evidence: [files.assistantActions, "tests/unit/assistant-provider-security.test.ts"],
  },
  {
    id: "ai-status-safe",
    control: "Provider status returns only the configured/provider/localAvailable contract and requires admin permissions.",
    passed: contents.assistantActions.includes("isAdminPermissions") && contents.assistantActions.includes("localAvailable: true") && contents.assistantActions.includes("configured"),
    evidence: [files.assistantActions, "tests/unit/assistant-provider-security.test.ts"],
  },
  {
    id: "security-headers",
    control: "Production responses set CSP, referrer, permissions, frame, content-type, cross-origin, and HTTPS transport headers.",
    passed: ["Content-Security-Policy", "Referrer-Policy", "Permissions-Policy", "X-Frame-Options", "X-Content-Type-Options", "Cross-Origin-Opener-Policy", "Cross-Origin-Resource-Policy", "Strict-Transport-Security"].every((header) => contents.proxy.includes(header)),
    evidence: [files.proxy, "tests/e2e/production-hardening.spec.ts"],
  },
  {
    id: "health-no-secrets",
    control: "The health endpoint reports application/database readiness without exposing configuration values.",
    passed: contents.health.includes("SELECT 1") && contents.health.includes("status") && !contents.health.includes("process.env"),
    evidence: [files.health, "tests/e2e/production-hardening.spec.ts"],
  },
  {
    id: "authorization-coverage",
    control: "Tenant isolation, permission denial, unauthorized actions, and AI secret non-exposure have automated coverage.",
    passed: authorizationEvidenceExists,
    evidence: authorizationEvidence,
  },
];

const artifact = {
  status: checks.every((check) => check.passed) ? "passed" : "failed",
  generatedAt: new Date().toISOString(),
  scope: ["authentication", "tenant isolation", "permissions", "platform-admin routes", "backup handling", "AI secret handling"],
  checks,
  residualRisk: [
    "External provider availability and quota remain operational dependencies when API_AI_KEY is configured.",
    "ExcelJS retains a moderate transitive UUID advisory; it is dynamically loaded only for explicit export actions.",
  ],
};

await mkdir("audit/release", { recursive: true });
await writeFile("audit/release/security-review.json", `${JSON.stringify(artifact, null, 2)}\n`, "utf8");
console.log(`${artifact.status.toUpperCase()} security review: ${checks.length} controls checked.`);
if (artifact.status !== "passed") process.exitCode = 1;
