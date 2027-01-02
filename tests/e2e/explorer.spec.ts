import { ALL_ENTRIES, CATEGORIES, CATEGORY_IDS, entriesIn } from "../../src/algorithms/catalog";
import { button, expect, test } from "./fixtures";

const heading = { level: 1 } as const;

test("landing page shows the real counts and leads to every category", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: `${ALL_ENTRIES.length} visualizations in ${CATEGORY_IDS.length} categories`,
    }),
  ).toBeVisible();
  for (const id of CATEGORY_IDS)
    await expect(
      page.locator("main li").filter({ has: page.locator(`a[href="/algorithms/${id}"]`) }),
    ).toContainText(String(entriesIn(id).length));
  await page.getByRole("link", { name: "Explore Algorithms" }).click();
  await expect(page.getByRole("heading", { ...heading, name: "Algorithms" })).toBeVisible();
});

test("search and filters combine and can be cleared", async ({ page }) => {
  await page.goto("/algorithms");
  const cards = page.locator("main section li");
  await expect(cards).toHaveCount(ALL_ENTRIES.length);
  await page.getByLabel("Search algorithms").fill("shortest path");
  await expect(cards.filter({ hasText: "Dijkstra's Algorithm" })).toHaveCount(1);
  await page.getByLabel("Difficulty").selectOption("Advanced");
  await expect(cards.filter({ hasText: "Breadth-First Search" })).toHaveCount(0);
  await page.getByLabel("Search algorithms").fill("nothing like this");
  await button(page, "Clear all filters").click();
  await expect(cards).toHaveCount(ALL_ENTRIES.length);
});

test("a category has its own address, which survives a reload", async ({ page }) => {
  await page.goto("/algorithms/graphs");
  await expect(page.getByRole("heading", { ...heading, name: "Graph Algorithms" })).toBeVisible();
  await button(page, /^Sorting/).click();
  await expect(page).toHaveURL(/\/algorithms\/sorting$/);
  await expect(page.getByRole("heading", { ...heading, name: "Sorting" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { ...heading, name: "Sorting" })).toBeVisible();
  await expect(page.locator("main section li")).toHaveCount(entriesIn("sorting").length);
});

test("favorites and recent visits are remembered", async ({ page }) => {
  await page.goto("/algorithms/sorting/heap-sort");
  await button(page, "Add Heap Sort to favorites").click();
  await page.goto("/algorithms");
  await expect(page.getByText("Recently visited")).toBeVisible();
  await page.getByLabel(/Favorites only/).check();
  await expect(page.locator("main section li")).toHaveCount(1);
  await expect(page.locator("main section li")).toContainText("Heap Sort");
});

test("every category page exists and an unknown address does not", async ({ request }) => {
  for (const id of CATEGORY_IDS) {
    const response = await request.get(`/algorithms/${id}`);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain(CATEGORIES[id].name);
  }
  expect((await request.get("/algorithms/graphs/unknown")).status()).toBe(404);
  expect((await request.get("/algorithms/sorting/bfs")).status()).toBe(404);
});
