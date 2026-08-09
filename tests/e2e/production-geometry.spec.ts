import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const username = process.env.E2E_USERNAME ?? "admin";
const password = process.env.E2E_PASSWORD ?? "admin@123";
const routes = [
  "/dashboard",
  "/products",
  "/products/new",
  "/batches",
  "/batches/new",
  "/parties",
  "/stock",
  "/stock/in",
  "/stock/out",
  "/purchases",
  "/sales",
  "/payments",
  "/returns",
  "/inventory/movements",
  "/ledger",
  "/expiry-alerts",
  "/reports",
  "/users",
  "/settings",
  "/backup",
  "/assistant-insights",
];
const viewports = [320, 375, 768, 1024, 1280, 1440, 1920];

test("authenticated route geometry and axe evidence are clean", async ({ page }) => {
  test.setTimeout(600_000);
  await page.goto("/login");
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });

  const evidence: {
    generatedAt: string;
    viewports: number[];
    routeCount: number;
    geometryIssues: Array<Record<string, unknown>>;
    axe: Array<Record<string, unknown>>;
  } = {
    generatedAt: new Date().toISOString(),
    viewports,
    routeCount: routes.length,
    geometryIssues: [],
    axe: [],
  };

  for (const width of viewports) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route, { waitUntil: "domcontentloaded", timeout: 30_000 });
      await expect(page.locator("main")).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(200);
      const result = await page.evaluate(() => {
        const root = document.querySelector("main") ?? document.body;
        const isVisible = (element: Element) => {
          const style = window.getComputedStyle(element);
          const rect = element.getBoundingClientRect();
          return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0" && !element.classList.contains("MuiSelect-nativeInput") && rect.width > 0 && rect.height > 0;
        };
        const visibleControls = Array.from(
          root.querySelectorAll("button, input, select, textarea, [role='button'], [role='combobox']"),
        ).filter((element) => isVisible(element) && element.getAttribute("aria-hidden") !== "true" && element.getAttribute("tabindex") !== "-1");
        const unlabeledControls = visibleControls.filter((element) => {
          const labelledBy = element.getAttribute("aria-labelledby");
          const ariaLabel = element.getAttribute("aria-label");
          const title = element.getAttribute("title");
          const id = element.getAttribute("id");
          const associatedLabel = id ? root.querySelector(`label[for='${CSS.escape(id)}']`) : null;
          const formControlLabel = element.closest(".MuiFormControlLabel-root")?.textContent;
          return !ariaLabel && !labelledBy && !title && !associatedLabel?.textContent?.trim() && !formControlLabel?.trim() && !element.textContent?.trim();
        });
        const undersizedControls = visibleControls.filter((element) => {
          const measurementTarget = element;
          const rect = measurementTarget.getBoundingClientRect();
          return Math.ceil(rect.width) < 44 || Math.ceil(rect.height) < 44;
        });
        const h1 = Array.from(root.querySelectorAll("h1")).filter(isVisible);
        const headings = Array.from(root.querySelectorAll("h1,h2,h3,h4,h5,h6"))
          .filter(isVisible)
          .map((element) => Number(element.tagName.slice(1)));
        return {
          path: window.location.pathname,
          scrollWidth: document.documentElement.scrollWidth,
          viewportWidth: window.innerWidth,
          h1Count: h1.length,
          headings,
          unlabeledControls: unlabeledControls.slice(0, 12).map((element) => element.outerHTML.slice(0, 240)),
          undersizedControls: undersizedControls.slice(0, 12).map((element) => element.outerHTML.slice(0, 240)),
        };
      });

      if (result.scrollWidth > result.viewportWidth || result.h1Count !== 1 || result.unlabeledControls.length || result.undersizedControls.length) {
        evidence.geometryIssues.push({ width, route, ...result });
      }

      if (width === 1280) {
        const axeResult = await new AxeBuilder({ page }).analyze();
        evidence.axe.push({ route, violations: axeResult.violations });
      }
    }
  }

  mkdirSync("audit/release", { recursive: true });
  writeFileSync("audit/release/route-geometry.json", JSON.stringify(evidence, null, 2));

  expect(evidence.geometryIssues, JSON.stringify(evidence.geometryIssues.slice(0, 3), null, 2)).toEqual([]);
  expect(
    evidence.axe.filter((entry) => (entry.violations as unknown[]).length > 0),
    JSON.stringify(evidence.axe.filter((entry) => (entry.violations as unknown[]).length > 0).slice(0, 3), null, 2),
  ).toEqual([]);
});
