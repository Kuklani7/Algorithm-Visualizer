import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { button, expect, expectNoOverflow, test, timeline } from "./fixtures";

const lane = (page: Page, name: string) => page.getByRole("article", { name });
const summary = (page: Page) => page.locator("[data-summary]");

test("compares merge sort with quick sort on a typed array", async ({ page }) => {
  await page.goto("/compare?preset=merge-quick");
  await expect(lane(page, "Merge Sort")).toBeVisible();
  await page.getByRole("textbox", { name: "Array" }).fill("5, 1, 4, 2");
  await page.getByRole("textbox", { name: "Array" }).press("Enter");
  await expect(summary(page)).toHaveCount(0);

  await button(page, "Next step").click();
  await expect(timeline(page)).toHaveValue("1");
  await button(page, "Jump to end").click();
  await expect(summary(page)).toBeVisible();
  await expect(page.getByRole("row", { name: /^Comparisons/ })).toBeVisible();
  for (const name of ["Merge Sort", "Quick Sort, last pivot"])
    await expect(lane(page, name)).toContainText("1, 2, 4, 5");

  // Independent lanes have their own controls.
  await page.getByText("Independent", { exact: true }).click();
  await expect(timeline(page)).toHaveCount(2);
  await expectNoOverflow(page);
});

test("compares Prim with Kruskal and expands one of them", async ({ page }) => {
  await page.goto("/compare");
  await page.getByLabel("Suggested comparison").selectOption("prim-kruskal");
  await button(page, "Jump to end").click();
  await expect(summary(page)).toBeVisible();
  await expect(lane(page, "Kruskal's Algorithm")).toBeVisible();
  await button(page, /^Expand Prim/).click();
  await expect(lane(page, "Kruskal's Algorithm")).toBeHidden();
});

test("runs a benchmark, exports it, and finds it again after a reload", async ({ page }) => {
  await page.goto("/benchmark");
  await button(page, "Run benchmark").click();
  await expect(page.locator('[data-results="complete"]')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("Median running time").first()).toBeVisible();

  const save = async (name: string) => {
    const download = page.waitForEvent("download");
    await button(page, name).click();
    return readFile(await (await download).path(), "utf8");
  };
  const csv = (await save("Export CSV")).trim().split(/\r?\n/);
  expect(csv.length).toBeGreaterThan(5);
  const json: unknown = JSON.parse(await save("Export JSON"));
  expect(json).toMatchObject({ version: 1, status: "complete" });

  await page.reload();
  await expect(page.getByRole("heading", { name: "Saved experiments (1)" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.locator("dt", { hasText: "Benchmarks completed" }).locator("+ dd")).toHaveText(
    "1",
  );
});

test("cancels a benchmark while it is running and can start another", async ({ page }) => {
  await page.goto("/benchmark");
  await page.getByLabel(/^Bubble Sort/).check();
  await button(page, "Detailed").click();
  await button(page, "Run benchmark").click();
  await expect(page.getByRole("progressbar", { name: "Benchmark progress" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /Size \d/ })).toBeVisible({
    timeout: 30_000,
  });
  await button(page, "Cancel benchmark").click();
  await expect(button(page, "Run benchmark")).toBeVisible();
  await expect(page.locator('[data-results="complete"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Saved experiments (0)" })).toBeVisible();

  await button(page, "Quick").click();
  await button(page, "Run benchmark").click();
  await expect(page.locator('[data-results="complete"]')).toBeVisible({ timeout: 60_000 });
});
