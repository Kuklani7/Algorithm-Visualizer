import { ALL_ENTRIES } from "../../src/algorithms/catalog";
import { button, expect, expectNoOverflow, finish, test, timeline } from "./fixtures";

const SECTIONS = [
  "The problem",
  "Intuition",
  "Input requirements",
  "Core strategy",
  "Example, step by step",
  "Why it is correct",
  "Reference code",
  "Common mistakes",
  "Edge cases",
  "Applications",
];

for (const { id, name, href, time } of ALL_ENTRIES) {
  test(`${name} runs, steps back and is explained`, async ({ page }) => {
    await page.goto(href);
    await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
    await expect(page.locator(`[data-workspace="${id}"]`)).toBeVisible();

    await finish(page);
    const last = Number(await timeline(page).getAttribute("max"));
    expect(last).toBeGreaterThan(0);
    await expect(timeline(page)).toHaveValue(String(last));
    await button(page, "Previous step").click();
    await expect(timeline(page)).toHaveValue(String(last - 1));
    await expect(page.locator("[data-line-active], [aria-current]").first()).toBeAttached();

    for (const section of SECTIONS)
      await expect(page.getByRole("heading", { name: section, exact: true })).toBeAttached();
    await expect(page.getByRole("heading", { name: `Time complexity: ${time}` })).toBeAttached();
    await page.locator("[data-code]").getByText("Python", { exact: true }).click();
    await expect(page.locator('[data-code="python"] pre')).toContainText("def ");
    await expectNoOverflow(page);
  });
}
