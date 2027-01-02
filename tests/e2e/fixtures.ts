import { test as base, expect, type Page } from "@playwright/test";

/** Every test also fails on an uncaught exception, a console error or a console warning. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        // Playwright says this itself, because the configuration blocks service workers.
        if (message.text() === "Service Worker registration blocked by Playwright") return;
        if (["error", "warning"].includes(message.type())) problems.push(message.text());
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function openPlayground(page: Page, id: string) {
  await page.goto(`/playground?algorithm=${id}`);
  await expect(page.locator(`[data-workspace="${id}"]`)).toBeVisible();
}

/** Narrow layouts show the explanation twice: below the controls and in the algorithm panel. */
export const result = (page: Page) => page.locator("[data-result]:visible").first();
/** Next.js adds an empty alert of its own for announcing routes. */
export const issue = (page: Page) => page.getByRole("alert").filter({ hasText: /\S/ }).first();
export const timeline = (page: Page) => page.getByLabel("Execution timeline");
export const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

export async function finish(page: Page) {
  await button(page, "Jump to end").click();
  await expect(result(page)).toBeVisible();
}

export async function expectNoOverflow(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
}
