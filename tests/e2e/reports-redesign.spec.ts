import { expect, test, type Page } from "@playwright/test";

const username = process.env.E2E_USERNAME ?? "admin";
const password = process.env.E2E_PASSWORD ?? "admin@123";

async function login(page: Page) {
  const testOrigin = `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? "3100"}`;
  await page.route("http://localhost:3000/**", async (route) => {
    const redirected = new URL(route.request().url());
    redirected.hostname = "127.0.0.1";
    redirected.port = new URL(testOrigin).port;
    await route.continue({ url: redirected.toString() });
  });
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
}

test("reports workspace exposes the analytics hierarchy and filters", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page);
  await page.goto("/reports", { waitUntil: "domcontentloaded" });

  await expect(page.getByRole("heading", { name: "Reports", exact: true })).toHaveCount(1);
  await expect(page.locator('input[type="date"]')).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Apply" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Quantity" })).toBeVisible();

  const search = page.locator('input[aria-label="Search products, parties, batches, and references..."]');
  await search.fill("MED");
  await search.press("Enter");
  await expect(page).toHaveURL(/search=MED/);

  await page.screenshot({ path: "test-results/reports-en-desktop.png", fullPage: true });
});

test("reports workspace remains readable in Arabic RTL", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.context().addCookies([
    {
      name: "pharmacy-crm:locale",
      value: "ar",
      url: `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? "3100"}`,
    },
  ]);
  await login(page);
  await page.goto("/reports", { waitUntil: "domcontentloaded" });

  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator('input[type="date"]')).toHaveCount(2);
  await page.screenshot({ path: "test-results/reports-ar-desktop.png", fullPage: true });
});

test("reports workspace avoids page overflow on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await login(page);
  await page.goto("/reports", { waitUntil: "domcontentloaded" });

  const geometry = await page.locator("body").evaluate((element) => ({
    clientWidth: element.clientWidth,
    scrollWidth: element.scrollWidth,
  }));
  expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth);
  await expect(page.getByRole("heading", { name: "Reports", exact: true })).toHaveCount(1);
  await page.screenshot({ path: "test-results/reports-en-mobile.png", fullPage: true });
});
