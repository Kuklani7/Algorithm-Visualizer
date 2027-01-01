import { button, expect, finish, openPlayground, result, test } from "./fixtures";

test("sorting: sorts a typed array and explains invalid text", async ({ page }) => {
  await openPlayground(page, "quick-sort");
  const input = page.getByRole("textbox", { name: "Array" });
  await input.fill("5, -2, 9, 5, 0");
  await finish(page);
  await expect(result(page)).toContainText("-2, 0, 5, 5, 9");
  await input.fill("5, x");
  await expect(input).toHaveAttribute("aria-invalid", "true");
});

test("searching: an unsorted array is sorted only on request", async ({ page }) => {
  await openPlayground(page, "binary-search");
  const input = page.getByRole("textbox", { name: /array/i }).first();
  await input.fill("9, 1, 5");
  const alert = page.getByRole("alert").filter({ hasText: /sort/i });
  await expect(alert).toBeVisible();
  await expect(input).toHaveValue("9, 1, 5");
  await alert.getByRole("button").first().click();
  await expect(input).toHaveValue("1, 5, 9");
  await finish(page);
});

test("dynamic programming: recomputes for new strings", async ({ page }) => {
  await openPlayground(page, "edit-distance");
  const inputs = page
    .getByLabel("Input", { exact: true })
    .locator("input[type=text], input:not([type])");
  await inputs.nth(0).fill("cat");
  await inputs.nth(1).fill("cart");
  await finish(page);
  await expect(result(page)).toContainText("1");
});

test("greedy: removing a row changes the schedule", async ({ page }) => {
  await openPlayground(page, "interval-scheduling");
  const remove = page.getByRole("button", { name: /^Remove .* \d+$/ });
  const before = await remove.count();
  await remove.first().click();
  await expect(remove).toHaveCount(before - 1);
  await finish(page);
});

test("grid: A* finds a new path after a wall is added", async ({ page }) => {
  await openPlayground(page, "a-star");
  await finish(page);
  await expect(result(page)).toContainText("18 moves");
  await button(page, "Clear walls").click();
  await finish(page);
  await expect(result(page)).toContainText("10 moves");
  const cell = page.locator('[data-cell="4,3"]');
  await cell.click();
  await expect(cell).toHaveAttribute("data-wall", "true");
  await finish(page);
  await expect(result(page)).toContainText("12 moves");
});

test("data structures: operations change the structure", async ({ page }) => {
  await openPlayground(page, "avl-tree");
  await page.getByText(/^Operation log/).click();
  await button(page, "Start empty").click();
  for (const key of ["10", "20", "30"]) {
    await page.getByLabel(/for insert$/).fill(key);
    await button(page, "Insert").click();
    await button(page, "Jump to end").click();
  }
  await expect(page.getByText(/^Operation log/)).toContainText("3 of");
  await expect(page.locator('[data-workspace="avl-tree"]')).toContainText(/rotat/i);
  await button(page, "Undo").click();
  await expect(page.getByText(/^Operation log/)).toContainText("2 of");
});
