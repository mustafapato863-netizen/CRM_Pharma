import { expect, test } from "@playwright/test";

const username = process.env.E2E_USERNAME ?? "admin";
const password = process.env.E2E_PASSWORD ?? "admin123";
const baseUrl = `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? "3100"}`;

test("Arabic mode keeps the workspace and DataGrid in RTL", async ({ page }) => {
  test.setTimeout(120_000);

  await page.context().addCookies([
    {
      name: "pharmacy-crm:locale",
      value: "ar",
      url: baseUrl,
    },
  ]);

  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });

  const rtlDrawer = await page.locator(".MuiDrawer-paper").first().boundingBox();
  const viewportWidth = page.viewportSize()?.width ?? 1280;
  expect(rtlDrawer?.x ?? 0).toBeGreaterThan(viewportWidth - 300);

  await page.goto("/inventory/movements", {
    waitUntil: "domcontentloaded",
    timeout: 30_000,
  });
  await expect(page.locator("main")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S+/);
  await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "ar_EG");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/inventory\/movements$/);

  const gridDirection = await page.locator(".MuiDataGrid-root").evaluate(
    (element) => getComputedStyle(element).direction,
  );
  expect(gridDirection).toBe("rtl");

  await page.screenshot({ path: "test-results/rtl-inventory-movements.png", fullPage: true });

  await page.goto("/stock", { waitUntil: "domcontentloaded", timeout: 30_000 });
  await expect(page.locator("main")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.screenshot({ path: "test-results/rtl-stock-quick-entry.png", fullPage: true });

  const languageButton = page.locator('button[aria-label]').filter({ hasText: "ع" }).first();
  await languageButton.click();
  await page.getByRole("menuitem", { name: /English/ }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr", { timeout: 30_000 });

  const englishDrawer = await page.locator(".MuiDrawer-paper").first().boundingBox();
  expect(englishDrawer?.x ?? Number.POSITIVE_INFINITY).toBeLessThan(20);
});
