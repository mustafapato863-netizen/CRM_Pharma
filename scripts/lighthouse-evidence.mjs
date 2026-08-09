import "dotenv/config";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const port = process.env.LIGHTHOUSE_PORT ?? "3130";
const baseUrl = `http://127.0.0.1:${port}`;
const distDir = process.env.NEXT_DIST_DIR ?? ".next-release";
const username = process.env.E2E_USERNAME ?? "admin";
const password = process.env.E2E_PASSWORD ?? "admin@123";
const chromePath = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const lighthouseCli = resolve("node_modules/lighthouse/cli/index.js");
const outputDir = resolve("audit/release/lighthouse");

function spawnServer() {
  const args = ["/d", "/s", "/c", `npm run start -- --hostname 127.0.0.1 --port ${port}`];
  return spawn(process.env.ComSpec ?? "cmd.exe", args, {
    cwd: process.cwd(),
    env: { ...process.env, NODE_ENV: "production", NEXTAUTH_URL: baseUrl, NEXT_DIST_DIR: distDir, PORT: port },
    stdio: ["ignore", "ignore", "pipe"],
    windowsHide: true,
  });
}

function stopServer(server) {
  if (!server?.pid) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore", windowsHide: true });
  } else {
    server.kill("SIGTERM");
  }
}

async function waitForServer() {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/login`, { redirect: "manual" });
      if (response.status >= 200 && response.status < 500) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
  }
  throw new Error(`Production server did not become ready at ${baseUrl}.`);
}

function runLighthouse(args, outputPath) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [lighthouseCli, ...args], {
      cwd: process.cwd(),
      env: { ...process.env, CHROME_PATH: chromePath },
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: true,
    });
    let stderr = "";
    child.stderr.on("data", (chunk) => { stderr += String(chunk); });
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolvePromise();
      else if (existsSync(outputPath)) resolvePromise({ cleanupWarning: "Report generated; Windows Chrome launcher cleanup returned EPERM." });
      else reject(new Error(stderr.trim() || `Lighthouse exited with code ${code}.`));
    });
  });
}

function score(report, category) {
  const value = report.categories?.[category]?.score;
  return typeof value === "number" ? Number((value * 100).toFixed(1)) : null;
}

async function main() {
  await mkdir(outputDir, { recursive: true });
  const server = spawnServer();
  const browser = await chromium.launch();
  const context = await browser.newContext({ baseURL: baseUrl });
  const page = await context.newPage();
  const runs = [];

  try {
    await waitForServer();
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.waitForLoadState("networkidle");
    await page.locator('button[type="submit"]').waitFor({ state: "visible" });
    await page.locator('input[name="username"]').fill(username);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(/\/dashboard/, { timeout: 30_000 });
    const cookieHeader = (await context.cookies())
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");

    for (const preset of ["mobile", "desktop"]) {
      for (let iteration = 1; iteration <= 3; iteration += 1) {
        const outputPath = resolve(outputDir, `${preset}-${iteration}.json`);
        const args = [
          `${baseUrl}/dashboard`,
          "--output=json",
          `--output-path=${outputPath}`,
          "--quiet",
          "--chrome-flags=--headless --no-sandbox --disable-gpu --disable-dev-shm-usage",
          `--extra-headers=${JSON.stringify({ Cookie: cookieHeader })}`,
          ...(preset === "desktop" ? ["--preset=desktop"] : []),
        ];
        const result = await runLighthouse(args, outputPath);
        const report = JSON.parse(await readFile(outputPath, "utf8"));
        runs.push({
          preset,
          iteration,
          performance: score(report, "performance"),
          accessibility: score(report, "accessibility"),
          bestPractices: score(report, "best-practices"),
          cleanupWarning: result?.cleanupWarning,
        });
      }
    }
  } finally {
    await context.close();
    await browser.close();
    stopServer(server);
  }

  const median = (values) => {
    const sorted = values.filter((value) => typeof value === "number").sort((a, b) => a - b);
    return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
  };
  const summaries = Object.fromEntries(["mobile", "desktop"].map((preset) => {
    const selected = runs.filter((run) => run.preset === preset);
    return [preset, {
      runs: selected.length,
      performance: median(selected.map((run) => run.performance)),
      accessibility: median(selected.map((run) => run.accessibility)),
      bestPractices: median(selected.map((run) => run.bestPractices)),
    }];
  }));
  const status = runs.length === 6 &&
    summaries.mobile.performance >= 90 &&
    summaries.desktop.performance >= 90 &&
    summaries.mobile.accessibility >= 95 &&
    summaries.desktop.accessibility >= 95
    ? "passed"
    : "pending";
  const artifact = {
    status,
    generatedAt: new Date().toISOString(),
    target: { baseUrl, distDir, route: "/dashboard", runsPerPreset: 3, authenticatedUser: "admin" },
    thresholds: { mobilePerformance: 90, desktopPerformance: 90, accessibility: 95 },
    median: summaries,
    runs,
  };
  await writeFile("audit/release/lighthouse.json", `${JSON.stringify(artifact, null, 2)}\n`, "utf8");
  console.log(JSON.stringify(artifact, null, 2));
  if (status !== "passed") process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Lighthouse evidence failed.");
  process.exitCode = 1;
});
