import type { Page } from "@playwright/test";
import { bfs } from "../../src/algorithms/graph/bfs";
import { getChallenge } from "../../src/learning/challenges";
import { getExercise } from "../../src/learning/manual";
import { createPredictions } from "../../src/learning/predictions";
import { button, expect, expectNoOverflow, test } from "./fixtures";

/** Every page starts with seed 1, so the tests can work out the right answers themselves. */
const SEED = 1;
const answers = (page: Page) => page.getByRole("group", { name: "Answers" });
const statistic = (page: Page, label: string) =>
  page.locator("dt", { hasText: label }).locator("+ dd");

async function give(
  page: Page,
  options: readonly { value: string; label: string }[] | null | undefined,
  value: string | undefined,
) {
  if (value === undefined) throw new Error("There is no valid answer.");
  const option = options?.find((o) => o.value === value);
  if (option) {
    await answers(page).getByRole("button", { name: option.label, exact: true }).click();
  } else {
    await page.getByLabel("Your answer").fill(value);
    await button(page, "Check answer").click();
  }
}

async function solveChallenge(page: Page, id: string) {
  const instance = getChallenge(id)?.create(SEED);
  await page.goto(`/challenges?id=${id}`);
  await button(page, /^Hint/).click();
  await expect(page.getByRole("list", { name: "Hints" }).getByRole("listitem")).toHaveCount(1);
  await give(page, instance?.options, instance?.solution);
  await expect(page.locator('[data-feedback="correct"]')).toBeVisible();
}

test("generates a counterexample to greedy coins and minimizes it", async ({ page }) => {
  await page.goto("/counterexamples?problem=coins&strategy=largest");
  await page.getByText("Flawed strategy").waitFor();
  await button(page, "Find a counterexample").click();
  await expect(page.locator('[data-search="done"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("[data-verdict]")).toHaveText("No. This input is a counterexample.");
  await expect(page.locator("[data-explanation]")).toContainText("First decision");

  await button(page, "Simplify input").click();
  const sizes = (await page.locator("[data-minimization] dt").allTextContents()).map((t) =>
    Number(/size (\d+)/.exec(t)?.[1]),
  );
  expect(sizes).toHaveLength(2);
  expect(sizes[1]).toBeLessThanOrEqual(sizes[0] ?? 0);
  await expect(page.locator("[data-verdict]")).toHaveText("No. This input is a counterexample.");
  await button(page, "Jump to the decision").click();
  await expectNoOverflow(page);
});

test("completes a prediction exercise", async ({ page }) => {
  const { questions } = createPredictions("bfs", bfs, SEED);
  await page.goto("/practice?algorithm=bfs");
  for (const question of questions) {
    await expect(page.getByRole("heading", { name: question.prompt, exact: true })).toBeVisible();
    await give(page, question.options, question.correct[0]);
    await expect(page.locator('[data-feedback="correct"]')).toBeVisible();
    await button(page, /^(Next question|See the result)$/).click();
  }
  await expect(page.locator('[data-session="done"]')).toContainText(
    `${questions.length} of ${questions.length} correct`,
  );
});

test("completes a manual run with one mistake", async ({ page }) => {
  let position = getExercise("binary-search")?.start(SEED);
  if (!position) throw new Error("The exercise is missing.");
  await page.goto("/practice?mode=manual&algorithm=binary-search");
  const { options, accepts } = position;
  await give(page, options, options?.find((o) => !accepts.includes(o.value))?.value ?? "999");
  await expect(page.locator('[data-feedback="wrong"]')).toBeVisible();
  while (position.result === null) {
    const [valid = ""] = position.accepts;
    await give(page, position.options, valid);
    position = position.next(valid);
  }
  await expect(page.locator('[data-session="done"]')).toContainText("1 mistake, 0 hints");
});

test("solves challenges and finds the results on the dashboard after a reload", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(page.getByText("Nothing here yet")).toBeVisible();
  await solveChallenge(page, "dijkstra-distance");
  await solveChallenge(page, "break-greedy-coins");

  for (let visit = 0; visit < 2; visit++) {
    if (visit === 0) await page.goto("/dashboard");
    else await page.reload();
    await expect(statistic(page, "Challenges solved")).toContainText("2");
    await expect(statistic(page, "Hints used")).toHaveText("2");
  }
  await button(page, "Reset progress").click();
  await button(page, "Yes, delete it").click();
  await expect(page.getByText("Nothing here yet")).toBeVisible();
});

test("checks the invariant on every step of a proof", async ({ page }) => {
  await page.goto("/correctness?algorithm=dijkstra");
  await expect(page.locator('[data-check="true"]')).toBeVisible();
  await button(page, "Jump to end").click();
  await expect(page.locator('[data-check="true"]')).toBeVisible();
});

test("recommends an algorithm after a few answers", async ({ page }) => {
  await page.goto("/recommend");
  for (
    let i = 0;
    i < 12 && (await page.getByRole("region", { name: "Recommendation" }).count()) === 0;
    i++
  )
    await page.locator("main fieldset").last().getByRole("radio").first().check();
  await expect(page.getByRole("region", { name: "Recommendation" })).toBeVisible();
});

test("the Learn menu opens, closes with Escape and leads to its pages", async ({ page }) => {
  await page.goto("/");
  const menu = button(page, "Learn");
  await menu.click();
  await expect(page.getByRole("link", { name: /^Challenges/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await page.getByRole("link", { name: /^Challenges/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Challenges" })).toBeVisible();

  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/playground");
  await button(page, "Menu").click();
  await page.getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
});
