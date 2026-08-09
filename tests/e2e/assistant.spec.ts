import { expect, type Page, test } from "@playwright/test";

const username = process.env.E2E_USERNAME ?? "admin";
const password = process.env.E2E_PASSWORD ?? "admin@123";

async function login(page: Page) {
  await page.goto("/login");
  await page.locator('input[name="username"]').fill(username);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });
}

test("AI assistant exposes an accessible chat interaction", async ({ page }) => {
  await login(page);

  const trigger = page.getByTestId("ai-assistant-trigger");
  await expect(trigger).toHaveAttribute("aria-label", "Open AI assistant");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");

  await trigger.click();

  const panel = page.locator("#ai-assistant-panel");
  await expect(panel).toHaveRole("dialog");
  await expect(panel).toHaveAttribute("aria-labelledby", "ai-assistant-title");
  await expect(page.getByRole("log", { name: "Assistant messages" })).toBeVisible();
  await expect(page.locator('input[aria-label="Ask your question here"]')).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");

  await page.keyboard.press("Escape");

  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("AI assistant answers a live CRM question locally", async ({ page }) => {
  await login(page);

  const trigger = page.getByTestId("ai-assistant-trigger");
  await trigger.click();

  const composer = page.locator('input[aria-label="Ask your question here"]');
  await composer.fill("How many products do we have?");
  await composer.press("Enter");

  const userBubble = page.locator(".MuiCard-root").filter({ hasText: "How many products do we have?" }).last();
  await expect(userBubble).toBeVisible();
  const userBubbleColors = await userBubble.evaluate((element) => {
    const text = element.querySelector(".MuiTypography-root");
    return {
      backgroundColor: getComputedStyle(element).backgroundColor,
      textColor: text ? getComputedStyle(text).color : "",
    };
  });
  expect(userBubbleColors.backgroundColor).toBe("rgb(29, 78, 216)");
  expect(userBubbleColors.textColor).toBe("rgb(255, 255, 255)");

  await expect(page.getByRole("log", { name: "Assistant messages" })).toContainText("Active products: 9", { timeout: 15_000 });
});
