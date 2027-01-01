import { button, expect, openPlayground, result, test, timeline } from "./fixtures";

test("keyboard shortcuts step, jump and restart", async ({ page }) => {
  await openPlayground(page, "bfs");
  const last = (await timeline(page).getAttribute("max")) ?? "";
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(timeline(page)).toHaveValue("2");
  await page.keyboard.press("ArrowLeft");
  await expect(timeline(page)).toHaveValue("1");
  await page.keyboard.press("End");
  await expect(timeline(page)).toHaveValue(last);
  await expect(result(page)).toBeVisible();
  await page.keyboard.press("Home");
  await expect(timeline(page)).toHaveValue("0");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("r");
  await expect(timeline(page)).toHaveValue("0");
});

test("plays to the end by itself, and Space pauses", async ({ page }) => {
  await openPlayground(page, "bubble-sort");
  await page.getByLabel("Speed").selectOption("4");
  await page.keyboard.press("Space");
  await expect(button(page, "Pause")).toBeVisible();
  await expect(timeline(page)).not.toHaveValue("0");
  await page.keyboard.press("Space");
  await expect(button(page, "Play")).toBeVisible();
  const paused = await timeline(page).inputValue();
  await page.waitForTimeout(800);
  await expect(timeline(page)).toHaveValue(paused);
  await button(page, "Play").click();
  await expect(result(page)).toBeVisible({ timeout: 25_000 });
  await expect(button(page, "Play")).toBeVisible();
});

test("shortcuts are ignored while typing", async ({ page }) => {
  await openPlayground(page, "bubble-sort");
  await page.keyboard.press("ArrowRight");
  await page.getByRole("textbox", { name: "Array" }).press("ArrowRight");
  await page.getByRole("textbox", { name: "Array" }).press("End");
  await expect(timeline(page)).toHaveValue("1");
});

test("switching the algorithm or leaving the page stops playback", async ({ page }) => {
  await openPlayground(page, "bfs");
  await button(page, "Play").click();
  await page.getByRole("combobox", { name: "Algorithm" }).selectOption("dfs");
  await expect(page.locator('[data-workspace="dfs"]')).toBeVisible();
  await expect(button(page, "Play")).toBeVisible();
  await expect(timeline(page)).toHaveValue("0");
  await expect(page).toHaveURL(/algorithm=dfs/);

  await button(page, "Play").click();
  await page.getByRole("link", { name: "Algorithms", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Algorithms" })).toBeVisible();
  await page.goBack();
  await expect(button(page, "Play")).toBeVisible();
});

test("an entry of the history opens that step", async ({ page }) => {
  await openPlayground(page, "merge-sort");
  await page.getByRole("button", { name: /^4 / }).click();
  await expect(timeline(page)).toHaveValue("3");
});
