import AxeBuilder from "@axe-core/playwright";
import { button, expect, openPlayground, test } from "./fixtures";

/** Automatic checks find a part of the possible problems. docs/accessibility.md lists the rest. */
const PAGES = [
  "/",
  "/algorithms",
  "/algorithms/graphs",
  "/algorithms/graphs/dijkstra",
  "/algorithms/data-structures/red-black-tree",
  "/compare",
  "/benchmark",
  "/counterexamples",
  "/challenges",
  "/challenges?id=mst-weight",
  "/practice",
  "/correctness",
  "/complexity",
  "/learn",
  "/learn/graph-traversal",
  "/recommend",
  "/dashboard",
  "/workspaces",
  "/notes",
  "/instructor",
  "/classroom",
  "/settings",
  "/about",
  "/privacy",
  "/embed/bfs",
];
const PLAYGROUNDS = ["dijkstra", "merge-sort", "knapsack", "red-black-tree", "a-star", "n-queens"];

const scan = async (page: Parameters<typeof button>[0]) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    // The names of drawn vertices and cells are sentences. The short labels inside them, such as
    // "d=0", are not repeated word by word.
    .disableRules(["label-content-name-mismatch"])
    .analyze();
  return violations.flatMap((v) =>
    v.nodes.map((n) => `${page.url()} ${v.id}: ${n.target.join(" ")} ${n.any[0]?.message ?? ""}`),
  );
};

for (const theme of ["light", "dark"])
  for (const part of [0, 1, 2])
    test(`pages have no detectable problems, ${theme} ${part + 1}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.addInitScript((t) => localStorage.setItem("algoscope-theme", t), theme);
      await page.emulateMedia({ reducedMotion: "reduce" });
      const problems: string[] = [];
      for (const path of PAGES.filter((_, i) => i % 3 === part)) {
        await page.goto(path, { waitUntil: "networkidle" });
        problems.push(...(await scan(page)));
      }
      for (const id of PLAYGROUNDS.filter((_, i) => i % 3 === part)) {
        await openPlayground(page, id);
        await button(page, "Next step").click();
        await page.waitForTimeout(400);
        problems.push(...(await scan(page)));
      }
      expect(problems).toEqual([]);
    });

test("dialogs and presentation mode have no detectable problems", async ({ page }) => {
  await openPlayground(page, "bfs");
  const problems: string[] = [];
  for (const name of ["Save", "Share", "Export", "Notes"]) {
    await button(page, name).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.waitForTimeout(300);
    problems.push(...(await scan(page)));
    await page.keyboard.press("Escape");
  }
  await button(page, "Present").click();
  await page.waitForTimeout(300);
  problems.push(...(await scan(page)));
  expect(problems).toEqual([]);
});
