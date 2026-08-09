import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const browserChannel = process.env.PLAYWRIGHT_BROWSER_CHANNEL;
const port = process.env.PLAYWRIGHT_PORT ?? "3100";
const baseURL = `http://127.0.0.1:${port}`;
const requestedServerMode = process.env.PLAYWRIGHT_SERVER_MODE;
const distDir =
  process.env.PLAYWRIGHT_DIST_DIR ??
  (requestedServerMode === "production" ? ".next-e2e" : ".next");
const serverMode =
  requestedServerMode ??
  (existsSync(`${distDir}/BUILD_ID`) ? "production" : "dev");
const serverCommand =
  serverMode === "production"
    ? `npm run start -- --hostname 127.0.0.1 --port ${port}`
    : `npm run dev -- --hostname 127.0.0.1 --port ${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  // Keep authenticated browser specs deterministic against the local PostgreSQL
  // session/auth path while still allowing independent visual checks to overlap.
  workers: process.env.CI ? 1 : 2,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    ...(browserChannel ? { channel: browserChannel } : {}),
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: serverCommand,
    env: {
      ...process.env,
      NEXTAUTH_URL: baseURL,
      NEXT_DIST_DIR: distDir,
      PORT: port,
    },
    url: `${baseURL}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
