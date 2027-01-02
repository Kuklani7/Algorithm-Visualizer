import { button, expect, expectNoOverflow, finish, openPlayground, test } from "./fixtures";

const SIZES = [
  [360, 740],
  [768, 1024],
  [1024, 768],
  [1920, 1080],
] as const;
/** One algorithm per kind of visualization. */
const SAMPLES = [
  "dijkstra",
  "floyd-warshall",
  "a-star",
  "merge-sort",
  "radix-sort",
  "binary-search",
  "knapsack",
  "weighted-interval-scheduling",
  "huffman-coding",
  "avl-tree",
  "linked-list",
  "hash-table",
];

for (const [width, height] of SIZES)
  test(`nothing overflows at ${width}×${height}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height });
    for (const path of ["/", "/algorithms", "/algorithms/graphs/bfs"]) {
      await page.goto(path);
      await expectNoOverflow(page);
    }
    for (const id of SAMPLES) {
      await openPlayground(page, id);
      await finish(page);
      await expectNoOverflow(page);
    }
  });

const TOOLS = [
  "/compare",
  "/benchmark",
  "/counterexamples",
  "/practice",
  "/practice?mode=manual",
  "/challenges",
  "/challenges?id=mst-weight",
  "/recommend",
  "/correctness",
  "/dashboard",
];
for (const [width, height] of [...SIZES, [1366, 768] as const])
  for (const theme of ["light", "dark"])
    test(`no tool overflows at ${width}×${height} in the ${theme} theme`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("algoscope-theme", t), theme);
      await page.setViewportSize({ width, height });
      for (const path of TOOLS) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expectNoOverflow(page);
      }
    });

test("the theme changes and is remembered", async ({ page }) => {
  await page.goto("/algorithms/graphs/dijkstra");
  const html = page.locator("html");
  const wasDark = (await html.getAttribute("class"))?.includes("dark") ?? false;
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const before = await background();
  await button(page, "Switch between light and dark theme").click();
  await expect.poll(background).not.toBe(before);
  await page.reload();
  await expect(html).toHaveClass(wasDark ? /^(?!.*\bdark\b)/ : /\bdark\b/);
  await expect.poll(background).not.toBe(before);
});

test("panels collapse and fullscreen hides the input", async ({ page }) => {
  await openPlayground(page, "merge-sort");
  const input = page.getByRole("complementary", { name: "Input" });
  await button(page, "Hide input panel").click();
  await expect(input).toBeHidden();
  await button(page, "Show input panel").click();
  await expect(input).toBeVisible();
  await button(page, "Hide algorithm panel").click();
  await expect(page.getByRole("complementary", { name: "Algorithm" })).toBeHidden();
  await button(page, "Fullscreen").click();
  await expect(input).toBeHidden();
  await button(page, "Next step").click();
  await button(page, "Leave fullscreen").click();
  await expect(input).toBeVisible();
});

test("works with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await openPlayground(page, "bfs");
  await finish(page);
});
