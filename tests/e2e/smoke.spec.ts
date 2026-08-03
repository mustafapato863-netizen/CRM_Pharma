import { expect, type Page, test } from "@playwright/test";

const username = process.env.E2E_USERNAME ?? "admin";
const password = process.env.E2E_PASSWORD ?? "admin123";
const baseUrl = `http://127.0.0.1:${process.env.PLAYWRIGHT_PORT ?? "3100"}`;
type ProtectedRoute = { path: string; expectedPath?: string };

async function login(page: Page) {
  await page.goto("/login");
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
}

async function assertPrivatePageMetadata(page: Page, routePath: string) {
  const expectedPath = new URL(routePath, baseUrl).pathname;
  const escapedPath = expectedPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  expect(await page.title()).not.toBe("");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /\S+/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    new RegExp(`${escapedPath}$`),
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", /\S+/);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", /\S+/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);
}

test("login page is reachable", async ({ page }) => {
  await page.goto("/login");

  await expect(page.locator('input[name="username"]')).toBeVisible();
  await expect(page.locator('input[name="password"]')).toBeVisible();
  await expect(page.locator('button[type="submit"]')).toBeVisible();
});

test("login page exposes complete private-app metadata", async ({ page }) => {
  await page.goto("/login");

  await expect(page).toHaveTitle(/Sign in \| Pharmacy CRM/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /pharmacy inventory and business management/i,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/login$/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    /Sign in \| Pharmacy CRM/,
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1);
});

test("protected routes redirect unauthenticated users", async ({ page }) => {
  await page.goto("/products", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/login(?:\?.*)?$/);
});

test("valid admin login opens protected workspace routes", async ({ page }) => {
  test.setTimeout(120_000);
  await login(page);

  const englishDrawer = await page.locator(".MuiDrawer-paper").first().boundingBox();
  expect(englishDrawer?.x ?? Number.POSITIVE_INFINITY).toBeLessThan(20);

  const collapseButton = page.getByRole("button", { name: "Collapse sidebar" });
  await expect(collapseButton).toBeVisible();
  await collapseButton.click();

  const collapsedDrawer = await page.locator(".MuiDrawer-paper").first().boundingBox();
  expect(collapsedDrawer?.width ?? Number.POSITIVE_INFINITY).toBeLessThan(100);
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();

  await page.getByRole("button", { name: "Expand sidebar" }).click();
  const expandedDrawer = await page.locator(".MuiDrawer-paper").first().boundingBox();
  expect(expandedDrawer?.width ?? 0).toBeGreaterThan(200);

  await page.goto("/products/new", { waitUntil: "domcontentloaded" });
  const generatedCode = page.locator('input[name="code"]:visible').last();
  await expect(generatedCode).toHaveValue(/^PRD-\d{6}$/);
  await expect(generatedCode).toHaveAttribute("readonly", "");
  await expect(generatedCode).not.toBeEditable();

  await page.goto("/assistant-insights", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: "AI Insights", exact: true })).toBeVisible();
  await expect(page.getByText("Tracked questions", { exact: true })).toBeVisible();

  const defaultProtectedRoutes: ProtectedRoute[] = [
    { path: "/dashboard" },
    { path: "/products" },
    { path: "/products/new" },
    { path: "/batches" },
    { path: "/batches/new" },
    { path: "/parties" },
    { path: "/stock" },
    { path: "/stock/in", expectedPath: "/stock?mode=in" },
    { path: "/stock/out", expectedPath: "/stock?mode=out" },
    { path: "/purchases" },
    { path: "/sales" },
    { path: "/payments" },
    { path: "/returns" },
    { path: "/inventory/movements" },
    { path: "/ledger" },
    { path: "/expiry-alerts" },
    { path: "/reports" },
    { path: "/users" },
    { path: "/settings" },
    { path: "/backup" },
    { path: "/assistant-insights" },
  ];
  const configuredRoutes = process.env.E2E_ROUTES?.split(",").filter(Boolean);
  const protectedRoutes: ProtectedRoute[] = configuredRoutes
    ? configuredRoutes.map((path) => ({ path }))
    : defaultProtectedRoutes;

  for (const route of protectedRoutes) {
    await page.goto(route.path, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await expect(page).toHaveURL(new URL(route.expectedPath ?? route.path, baseUrl).toString());
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.locator("main")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("body")).not.toContainText("Application error");
    await assertPrivatePageMetadata(page, route.expectedPath ?? route.path);
  }
});

test("invalid credentials stay on login", async ({ page }) => {
  await page.goto("/login");
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill("wrong-password");
  await page.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/\/login/);
  await expect(page.locator("body")).toContainText(/Invalid username or password|اسم المستخدم أو كلمة المرور غير صحيحة/);
});
