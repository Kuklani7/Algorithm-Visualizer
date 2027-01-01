import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { button, expect, finish, issue, openPlayground, result, test } from "./fixtures";

const vertices = (page: Page) => page.locator("[data-vertex]");
const edges = (page: Page) => page.locator("[data-edge]");
const vertex = (page: Page, name: string) => page.locator(`[data-vertex="${name}"]`);

test("draws a weighted graph from nothing and solves it", async ({ page }) => {
  await openPlayground(page, "dijkstra");
  await button(page, "Clear").click();
  await expect(vertices(page)).toHaveCount(0);
  await expect(issue(page)).toBeVisible();

  await button(page, "Add vertex").click();
  const canvas = page.getByRole("group", { name: /graph/i }).first();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("The canvas is not visible");
  for (const x of [0.3, 0.5, 0.7])
    await page.mouse.click(box.x + box.width * x, box.y + box.height * 0.5);
  await expect(vertices(page)).toHaveCount(3);

  await button(page, "Add edge").click();
  for (const [a, b] of [
    ["A", "B"],
    ["B", "C"],
  ] as const) {
    await vertex(page, a).click();
    await vertex(page, b).click();
  }
  await expect(edges(page)).toHaveCount(2);

  await button(page, "Select and move").click();
  await edges(page).first().click();
  await page.locator("#edge-weight").fill("7");
  await page.keyboard.press("Enter");
  await button(page, "Set target vertex").click();
  await vertex(page, "C").click();
  await finish(page);
  await expect(result(page)).toContainText("A → B → C, total cost 8");
});

test("undo and redo, by button and keyboard", async ({ page }) => {
  await openPlayground(page, "bfs");
  await button(page, "Delete").click();
  await vertex(page, "H").click();
  await expect(vertices(page)).toHaveCount(7);
  await button(page, "Undo").click();
  await expect(vertices(page)).toHaveCount(8);
  await page.keyboard.press("Control+y");
  await expect(vertices(page)).toHaveCount(7);
  await page.keyboard.press("Control+z");
  await expect(vertices(page)).toHaveCount(8);
});

test("renames a vertex", async ({ page }) => {
  await openPlayground(page, "bfs");
  await vertex(page, "B").click();
  await page.getByLabel("Vertex", { exact: true }).fill("Hub");
  await page.keyboard.press("Enter");
  await expect(vertex(page, "B")).toContainText("Hub");
});

test("dragging moves a vertex without restarting the run", async ({ page }) => {
  await openPlayground(page, "bfs");
  await page.keyboard.press("ArrowRight");
  const before = await vertex(page, "E").boundingBox();
  if (!before) throw new Error("E is not visible");
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await page.mouse.move(before.x + 80, before.y + 60, { steps: 5 });
  await page.mouse.up();
  const after = await vertex(page, "E").boundingBox();
  expect(Math.abs((after?.x ?? 0) - before.x)).toBeGreaterThan(20);
  await expect(page.getByLabel("Execution timeline")).toHaveValue("1");
});

test("explains a negative weight and offers an algorithm that accepts it", async ({ page }) => {
  await openPlayground(page, "dijkstra");
  await edges(page).first().click();
  await page.locator("#edge-weight").fill("-3");
  await page.keyboard.press("Enter");
  await expect(issue(page)).toContainText(/negative/i);
  await button(page, "Use Bellman-Ford").click();
  await expect(page.locator('[data-workspace="bellman-ford"]')).toBeVisible();
  await finish(page);
});

test("converts a directed graph only after the button is pressed", async ({ page }) => {
  await openPlayground(page, "prim");
  await page.getByText("Directed", { exact: true }).click();
  const alert = page.getByRole("alert").filter({ hasText: /undirected/i });
  await expect(alert).toBeVisible();
  await alert.getByRole("button").first().click();
  await expect(alert).toBeHidden();
  await finish(page);
});

test("every template loads, and the representations follow the graph", async ({ page }) => {
  await openPlayground(page, "bfs");
  const select = page.getByLabel("Example graphs");
  const names = await select.locator("option:not([disabled])").allTextContents();
  expect(names).toHaveLength(12);
  for (const name of names) {
    await select.selectOption(name);
    await expect(vertices(page).first()).toBeVisible();
  }
  await page.getByText("Representations").click();
  await button(page, "Clear").click();
  await expect(page.getByLabel("Graph representation").locator("th[scope=row], li")).toHaveCount(0);
});

test("exports a graph that can be imported again, and rejects a broken file", async ({ page }) => {
  await openPlayground(page, "dijkstra");
  await page.getByText("Import and export").click();
  const download = page.waitForEvent("download");
  await button(page, "Export JSON").click();
  const text = await readFile(await (await download).path(), "utf8");

  await button(page, "Clear").click();
  await expect(vertices(page)).toHaveCount(0);
  const upload = (name: string, content: string) =>
    page.getByLabel("Graph file").setInputFiles({
      name,
      mimeType: "application/json",
      buffer: Buffer.from(content),
    });
  await upload("graph.json", text);
  await expect(vertices(page)).toHaveCount(6);
  await upload("broken.json", "{");
  await expect(page.getByLabel("Input").getByRole("status").last()).not.toContainText("Imported");
  await expect(vertices(page)).toHaveCount(6);
});

test("generates a random graph", async ({ page }) => {
  await openPlayground(page, "kruskal");
  await page.getByText("Random graph").click();
  await page.getByLabel("Vertices", { exact: true }).fill("10");
  await button(page, "Generate").click();
  await expect(vertices(page)).toHaveCount(10);
  await finish(page);
});
