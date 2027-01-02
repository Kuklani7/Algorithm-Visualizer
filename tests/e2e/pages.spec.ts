import { button, expect, expectNoOverflow, openPlayground, test } from "./fixtures";

const PAGES = [
  "/",
  "/learn",
  "/learn/graph-traversal",
  "/complexity",
  "/settings",
  "/workspaces",
  "/notes",
  "/about",
  "/privacy",
  "/offline",
  "/instructor",
  "/classroom",
  "/exercise",
  "/embed/dijkstra",
];
for (const width of [320, 375, 390, 768, 1024, 1366, 1440, 1920])
  test(`new pages fit into ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of PAGES) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoOverflow(page);
    }
    await page.goto("/instructor");
    await button(page, "New exercise").click();
    await expectNoOverflow(page);
    await page.goto("/classroom");
    await button(page, "Open a room").click();
    await expect(page.getByLabel("Execution timeline")).toBeVisible();
    await expectNoOverflow(page);
  });

test("only embeds can be framed, and they follow the address", async ({ page, request }) => {
  const embed = await request.get("/embed/bfs");
  expect(embed.headers()["x-frame-options"]).toBeUndefined();
  expect(embed.headers()["content-security-policy"]).toContain("frame-ancestors *");
  const site = await request.get("/playground");
  expect(site.headers()["x-frame-options"]).toBe("DENY");
  expect(site.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");

  await page.goto("/embed/bfs?theme=light&step=5&explanation=off");
  await expect(page.getByLabel("Execution timeline")).toHaveValue("4");
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await expect(page.locator("[data-explanation], [data-result]")).toHaveCount(0);
});

test("broken links are explained and do not break the page", async ({ page }) => {
  await page.goto("/playground#session=notvalid");
  await expect(page.getByRole("alert").filter({ hasText: "example input is shown" })).toBeVisible();
  await expect(page.locator("[data-workspace]")).toBeVisible();
  await page.goto("/playground?algorithm=nonsense");
  await expect(page.getByText("There is no algorithm with the name in this link.")).toBeVisible();
});

test("settings apply at once and survive a reload", async ({ page }) => {
  await page.goto("/settings");
  await page.getByText("Color vision friendly").click();
  await page.getByText("Larger", { exact: true }).click();
  const size = () =>
    page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize));
  await expect.poll(size).toBeGreaterThan(16);
  await page.reload();
  await expect.poll(size).toBeGreaterThan(16);
  await openPlayground(page, "bfs");
});

test("the tour is offered once and can be taken", async ({ page }) => {
  await page.goto("/playground");
  await page.evaluate(() => localStorage.removeItem("algoscope-tour"));
  await page.reload();
  await button(page, "Take the tour").click();
  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`${i} of 5`)).toBeVisible();
    await button(page, i < 5 ? "Next" : "Finish").click();
  }
  await page.reload();
  await expect(page.locator("[data-workspace]")).toBeVisible();
  await expect(button(page, "Take the tour")).toHaveCount(0);
});

test("the presentation shows the current step and closes with Escape", async ({ page }) => {
  await openPlayground(page, "merge-sort");
  await button(page, "Present").click();
  await expect(page.locator("[data-presentation]")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByLabel("Execution timeline")).toHaveValue("1");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-presentation]")).toHaveCount(0);
});

test("pictures and reports are created in the browser", async ({ page }) => {
  await openPlayground(page, "dijkstra");
  const dialog = page.getByRole("dialog");
  for (const [format, type] of [
    ["PNG", "png"],
    ["SVG", "svg"],
    ["JSON", "json"],
    ["CSV", "csv"],
  ] as const) {
    await button(page, "Export").click();
    await dialog.getByText(format, { exact: true }).click();
    const waiting = page.waitForEvent("download");
    await dialog.getByRole("button", { name: `Download ${format}` }).click();
    expect((await waiting).suggestedFilename()).toMatch(new RegExp(`\\.${type}$`));
  }
});
