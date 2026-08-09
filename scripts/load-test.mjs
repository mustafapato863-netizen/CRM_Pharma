import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const port = process.env.LOAD_TEST_PORT ?? "3110";
const baseUrl = `http://127.0.0.1:${port}`;
const distDir = process.env.NEXT_DIST_DIR ?? ".next-next16";
const username = process.env.E2E_USERNAME ?? "admin";
const password = process.env.E2E_PASSWORD ?? "admin@123";
const routes = ["/dashboard", "/products", "/inventory/movements", "/reports"];
const iterations = Number(process.env.LOAD_TEST_ITERATIONS ?? 5);

function percentile(values, fraction) {
  const sorted = [...values].sort((left, right) => left - right);
  if (!sorted.length) return 0;
  return Number(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1)].toFixed(2));
}

function summarize(samples) {
  const latencies = samples.map((sample) => sample.durationMs);
  const failures = samples.filter((sample) => !sample.ok).length;
  const totalSeconds = latencies.reduce((sum, value) => sum + value, 0) / 1000;
  return {
    samples: samples.length,
    p50Ms: percentile(latencies, 0.5),
    p95Ms: percentile(latencies, 0.95),
    p99Ms: percentile(latencies, 0.99),
    errorRate: samples.length ? Number((failures / samples.length).toFixed(4)) : 0,
    throughputPerSecond: totalSeconds > 0 ? Number((samples.length / totalSeconds).toFixed(2)) : 0,
  };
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
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Production server did not become ready at ${baseUrl}.`);
}

function stopServer(server) {
  if (!server?.pid) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
  } else {
    server.kill("SIGTERM");
  }
}

async function main() {
  const serverCommand = process.platform === "win32" ? process.env.ComSpec ?? "cmd.exe" : "npm";
  const serverArgs = process.platform === "win32"
    ? ["/d", "/s", "/c", `npm run start -- --hostname 127.0.0.1 --port ${port}`]
    : ["run", "start", "--", "--hostname", "127.0.0.1", "--port", port];
  const server = spawn(serverCommand, serverArgs, {
    env: { ...process.env, NODE_ENV: "production", NEXTAUTH_URL: baseUrl, NEXT_DIST_DIR: distDir, PORT: port },
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stderr.on("data", () => {});

  const startedAt = new Date().toISOString();
  const routeSamples = [];
  const assistantSamples = [];
  const healthSamples = [];
  const browser = await chromium.launch();
  const context = await browser.newContext({ baseURL: baseUrl });
  const page = await context.newPage();

  try {
    await waitForServer();
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await page.locator('input[name="username"]').fill(username);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(/\/dashboard/, { timeout: 30_000 });

    for (let iteration = 0; iteration < iterations; iteration += 1) {
      for (const route of routes) {
        const started = performance.now();
        let ok = true;
        try {
          await page.goto(route, { waitUntil: "domcontentloaded", timeout: 30_000 });
          await page.locator("main").waitFor({ state: "visible", timeout: 15_000 });
        } catch {
          ok = false;
        }
        routeSamples.push({ route, iteration: iteration + 1, ok, durationMs: Number((performance.now() - started).toFixed(2)) });
      }
    }

    for (let iteration = 0; iteration < iterations; iteration += 1) {
      const started = performance.now();
      let ok = true;
      try {
        await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
        await page.getByTestId("ai-assistant-trigger").click();
        const composer = page.locator('input[aria-label="Ask your question here"]');
        await composer.fill("How many products do we have?");
        await composer.press("Enter");
        await page.getByRole("log", { name: "Assistant messages" }).getByText(/Active products:/).waitFor({ state: "visible", timeout: 15_000 });
      } catch {
        ok = false;
      }
      assistantSamples.push({ iteration: iteration + 1, ok, durationMs: Number((performance.now() - started).toFixed(2)) });
      await page.keyboard.press("Escape").catch(() => {});
    }

    for (let batch = 0; batch < iterations; batch += 1) {
      const samples = await Promise.all(Array.from({ length: 5 }, async (_, index) => {
        const started = performance.now();
        let ok = false;
        let status = 0;
        try {
          const response = await fetch(`${baseUrl}/api/health`, { cache: "no-store" });
          status = response.status;
          const body = await response.json();
          ok = response.ok && body.status === "ok" && body.database === "ok";
        } catch {
          ok = false;
        }
        return { batch: batch + 1, request: index + 1, ok, status, durationMs: Number((performance.now() - started).toFixed(2)) };
      }));
      healthSamples.push(...samples);
    }

    const artifact = {
      status: [...routeSamples, ...assistantSamples, ...healthSamples].every((sample) => sample.ok) ? "passed" : "failed",
      generatedAt: new Date().toISOString(),
      startedAt,
      target: { baseUrl, distDir, routes, iterations, authenticatedUser: "admin" },
      routePageLoads: summarize(routeSamples),
      assistantLocalQueries: summarize(assistantSamples),
      healthChecks: {
        ...summarize(healthSamples),
        statuses: [...new Set(healthSamples.map((sample) => sample.status))],
        databaseAvailability: healthSamples.every((sample) => sample.ok),
        concurrentBatchSize: 5,
      },
    };
    await mkdir("audit/release", { recursive: true });
    await writeFile("audit/release/load-test.json", `${JSON.stringify(artifact, null, 2)}\n`, "utf8");
    console.log(JSON.stringify(artifact, null, 2));
    if (artifact.status !== "passed") process.exitCode = 1;
  } finally {
    await context.close();
    await browser.close();
    stopServer(server);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Load test failed.");
  process.exitCode = 1;
});
