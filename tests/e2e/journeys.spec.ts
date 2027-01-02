/** Ten complete journeys, from the first click to the state after a reload. */
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import {
  button,
  expect,
  expectNoOverflow,
  finish,
  openPlayground,
  result,
  test,
  timeline,
} from "./fixtures";

const dialog = (page: Page) => page.getByRole("dialog");
const shareLink = async (page: Page) => {
  const field = dialog(page).getByLabel("Link", { exact: true });
  await expect(field).toHaveValue(/#session=/);
  return field.inputValue();
};
async function download(page: Page, click: () => Promise<void>) {
  const waiting = page.waitForEvent("download");
  await click();
  return readFile(await (await waiting).path(), "utf8");
}
/** Saving happens in the background. The page itself says when it is done. */
const reload = (page: Page) => page.reload({ waitUntil: "load" });

test("1. watches breadth-first search", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Launch Playground" }).click();
  await expect(page.locator('[data-workspace="bfs"]')).toBeVisible();
  await page.getByLabel("Speed").selectOption({ label: "4x" });
  await button(page, "Play").click();
  await expect.poll(async () => Number(await timeline(page).inputValue())).toBeGreaterThan(2);
  await button(page, "Pause").click();
  const at = Number(await timeline(page).inputValue());
  await button(page, "Previous step").click();
  await expect(timeline(page)).toHaveValue(String(at - 1));
  await button(page, "Play").click();
  await expect(result(page)).toBeVisible({ timeout: 30_000 });
});

test("2. shares Dijkstra on an own graph, and the link opens the same state", async ({
  page,
  context,
}) => {
  await openPlayground(page, "dijkstra");
  await page.getByText("Import and export", { exact: true }).click();
  const own = JSON.parse(await download(page, () => button(page, "Export JSON").click())) as {
    graph: { edges: { weight: number }[] };
  };
  own.graph.edges.forEach((edge, i) => (edge.weight = 1 + ((i * 7) % 11)));
  await page.getByLabel("Graph file").setInputFiles({
    name: "own.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(own)),
  });
  await expect(page.getByText("Imported own.json.")).toBeVisible();
  await finish(page);
  const answer = await result(page).innerText();
  const step = await timeline(page).inputValue();
  await button(page, "Share").click();
  const link = await shareLink(page);

  const other = await context.newPage();
  await other.goto(link);
  await expect(other.getByRole("region", { name: "Shared session" })).toContainText("Dijkstra");
  await expect(timeline(other)).toHaveValue(step);
  await expect(result(other)).toHaveText(answer, { useInnerText: true });
});

test("3. compares quick sort with merge sort and shares the comparison", async ({
  page,
  context,
}) => {
  await page.goto("/compare?preset=merge-quick");
  await page.getByRole("textbox", { name: "Array" }).fill("9, 2, 7, 2");
  await page.getByRole("textbox", { name: "Array" }).press("Enter");
  await button(page, "Jump to end").click();
  await expect(page.locator("[data-summary]")).toBeVisible();
  await button(page, "Share").click();
  const link = await shareLink(page);

  const other = await context.newPage();
  await other.goto(link);
  await expect(other.getByRole("textbox", { name: "Array" })).toHaveValue("9, 2, 7, 2");
  await expect(other.locator("[data-summary]")).toBeVisible();
});

test("4. cancels a benchmark, completes one, and restores it from a file", async ({ page }) => {
  await page.goto("/benchmark");
  await button(page, "Detailed").click();
  await button(page, "Run benchmark").click();
  await button(page, "Cancel benchmark").click();
  await button(page, "Quick").click();
  await button(page, "Run benchmark").click();
  await expect(page.locator('[data-results="complete"]')).toBeVisible({ timeout: 60_000 });
  const json = await download(page, () => button(page, "Export JSON").click());

  await button(page, "Clear").click();
  await button(page, /^Delete all/).click();
  await expect(page.getByRole("heading", { name: "Saved experiments (0)" })).toBeVisible();
  await page
    .getByLabel("Experiment file")
    .setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(json) });
  await expect(page.getByRole("heading", { name: "Saved experiments (1)" })).toBeVisible();
  await reload(page);
  await expect(page.getByRole("heading", { name: "Saved experiments (1)" })).toBeVisible();
});

test("5. finds, simplifies, keeps and shares a counterexample", async ({ page, context }) => {
  await page.goto("/counterexamples?problem=coins&strategy=largest");
  await button(page, "Find a counterexample").click();
  await expect(page.locator('[data-search="done"]')).toBeVisible({ timeout: 30_000 });
  await button(page, "Simplify input").click();
  await expect(page.locator("[data-verdict]")).toContainText("No.");
  await button(page, "Keep in notes").click();
  await expect(page.getByText("Added to your notes.")).toBeVisible();
  await button(page, "Share").click();
  const link = await shareLink(page);

  const other = await context.newPage();
  await other.goto(link);
  await expect(other.locator("[data-verdict]")).toContainText("No.");
  await other.goto("/notes");
  await expect(other.getByRole("list", { name: "Notes" }).getByRole("listitem")).toHaveCount(1);
});

test("6. learns dynamic programming, and the progress stays", async ({ page }) => {
  await page.goto("/learn/dynamic-programming");
  await expect(page.getByRole("progressbar").first()).toHaveAttribute("value", "0");
  await openPlayground(page, "fibonacci");
  await finish(page);
  await page.goto("/learn/dynamic-programming");
  await expect(page.getByRole("progressbar").first()).toHaveAttribute("value", "1");
  await reload(page);
  await expect(page.getByRole("progressbar").first()).toHaveAttribute("value", "1");
});

test("7. saves a workspace and keeps it through reload, export, deletion and import", async ({
  page,
}) => {
  await openPlayground(page, "bubble-sort");
  await button(page, "Next step").click();
  await button(page, "Save").click();
  await dialog(page).getByLabel("Name").fill("My sort");
  await dialog(page).getByLabel("Tags, separated by commas").fill("exam, week 2");
  await dialog(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("group", { name: "Workspace tools" })).toContainText("My sort");

  // Changes of a saved workspace are kept without asking.
  await page.getByRole("textbox", { name: "Array" }).fill("3, 1, 2");
  await page.getByRole("textbox", { name: "Array" }).press("Enter");
  await expect(page.getByRole("group", { name: "Workspace tools" })).toContainText("Saved");
  await page.goto("/workspaces");
  await page.getByPlaceholder("Search names, tags and algorithms").fill("week");
  const list = page.getByRole("list", { name: "Workspaces" });
  await expect(list.getByRole("listitem")).toHaveCount(1);
  const file = await download(page, () => button(page, "Export My sort").click());

  await button(page, "Delete My sort").click();
  await expect(list).toHaveCount(0);
  await page.getByLabel("Workspace or session file").setInputFiles({
    name: "my.json",
    mimeType: "application/json",
    buffer: Buffer.from(file),
  });
  await page.goto("/workspaces");
  await list
    .getByRole("link", { name: /My sort/ })
    .first()
    .click();
  await expect(page.locator('[data-workspace="bubble-sort"]')).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Array" })).toHaveValue("3, 1, 2");
});

test("8. builds an exercise, shares it, and a student solves it", async ({ page, context }) => {
  await page.goto("/instructor");
  await button(page, "New exercise").click();
  await page.getByLabel("Title").fill("Queue order");
  await button(page, "Add a hint").click();
  await page.getByRole("textbox", { name: "Hint 1" }).fill("A queue is first in, first out.");
  await button(page, "Save exercise").click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await button(page, "Share").click();
  const link = await shareLink(page);

  const student = await context.newPage();
  await student.goto(link);
  await expect(student.getByRole("heading", { name: "Queue order" })).toBeVisible();
  await button(student, /^Hint/).click();
  await expect(student.getByText("A queue is first in, first out.")).toBeVisible();
  await student.getByLabel("Your answer").fill("A, B, C, D, E, H, F, G");
  await button(student, "Check answer").click();
  await expect(student.locator('[data-feedback="wrong"]')).toBeVisible();
  await student.getByLabel("Your answer").fill("A, D, C, B, G, F, E, H");
  await button(student, "Check answer").click();
  await expect(student.locator('[data-feedback="correct"]')).toBeVisible();
  await expect(student.getByText("2 attempts, 1 hint.")).toBeVisible();

  // A class can also answer together. Rooms connect tabs when there is no server.
  await page.goto("/classroom");
  await button(page, "Open a room").click();
  const code = (await page.getByRole("heading", { level: 1 }).innerText()).split(/\s+/).pop() ?? "";
  await student.goto("/classroom");
  await student.getByLabel("Code").fill(code.toLowerCase());
  await student.getByLabel("Name").fill("Ada");
  await button(student, "Join").click();
  await expect(page.getByText("1 person is here")).toBeVisible();
  await button(page, "Next step").click();
  await button(page, "Ask what happens next").click();
  await student.getByRole("group", { name: "Answers" }).getByRole("button").first().click();
  await expect(page.getByText("1 of 1 answered")).toBeVisible();
  await expect(student.getByText("(correct)")).toHaveCount(0);
  await button(page, "Show the result").click();
  await expect(student.getByText("(correct)")).toBeVisible();
  await button(page, "End the room").click();
  await page.getByRole("button", { name: "End the room" }).last().click();
  await expect(student.getByText("The room has ended")).toBeVisible();
});

test("9. works with the keyboard alone", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#content")).toBeFocused();

  await page.keyboard.press("Control+k");
  await expect(page.getByPlaceholder("Try MST, LCS or settings")).toBeFocused();
  await page.keyboard.type("insertion sort");
  await expect(page.getByRole("option").first()).toContainText("Insertion Sort");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Insertion Sort");

  await openPlayground(page, "insertion-sort");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(timeline(page)).toHaveValue("2");
  await page.keyboard.press("End");
  await expect(result(page)).toBeVisible();
  await page.keyboard.press("Home");
  await expect(timeline(page)).toHaveValue("0");

  const share = button(page, "Share");
  await share.focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(share).toBeFocused();
});

test("10. finds and runs an algorithm on a phone", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto("/");
  await button(page, "Menu").tap();
  await page.getByRole("link", { name: "Algorithms", exact: true }).tap();
  await page.getByPlaceholder("Search by name or topic").fill("kruskal");
  await page
    .getByRole("link", { name: /Kruskal/ })
    .first()
    .tap();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kruskal");
  await expectNoOverflow(page);
  await openPlayground(page, "kruskal");
  await button(page, "Jump to end").tap();
  await expect(result(page)).toBeVisible();
  await expectNoOverflow(page);
  await context.close();
});
