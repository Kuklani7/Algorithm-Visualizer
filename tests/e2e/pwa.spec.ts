import { expect, test } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

test("opened pages work without a connection, and others say so", async ({ page, context }) => {
  await page.goto("/playground?algorithm=merge-sort");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  // The worker answers from the second visit on.
  await page.reload();
  await expect(page.locator('[data-workspace="merge-sort"]')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
  await page.reload({ waitUntil: "networkidle" });

  await context.setOffline(true);
  await page.goto("/playground?algorithm=merge-sort");
  await expect(page.locator('[data-workspace="merge-sort"]')).toBeVisible();
  await page.getByRole("button", { name: "Jump to end" }).click();
  await expect(page.locator("[data-result]:visible").first()).toBeVisible();
  await page.goto("/compare");
  await expect(page.getByRole("heading", { name: "You are offline" })).toBeVisible();
});

test("the manifest and its icons exist", async ({ request }) => {
  const manifest = (await (await request.get("/manifest.webmanifest")).json()) as {
    icons: { src: string }[];
  };
  for (const { src } of manifest.icons) {
    const icon = await request.get(src);
    expect(icon.ok()).toBe(true);
    expect(icon.headers()["content-type"]).toBe("image/png");
  }
});
