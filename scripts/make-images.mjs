/**
 * Creates the link previews and app icons: node scripts/make-images.mjs [origin]
 * Needs a running site. The previews are screenshots of real executions, not drawings.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const origin = process.argv[2] ?? "http://localhost:3000";
await mkdir("public/og", { recursive: true });
await mkdir("public/icons", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  // Wide enough for the two-column layout. The images are 1200 by 630 pixels.
  viewport: { width: 1320, height: 693 },
  deviceScaleFactor: 1200 / 1320,
  colorScheme: "dark",
  reducedMotion: "reduce",
  serviceWorkers: "block",
});

const index = await (await fetch(`${origin}/search-index.json`)).json();
const ids = index.flatMap((e) => e.href.match(/^\/algorithms\/[\w-]+\/([\w-]+)$/)?.[1] ?? []);
if (ids.length === 0) throw new Error("The search index lists no algorithms.");

const waiting = [...ids];
await Promise.all(
  Array.from({ length: 5 }, async () => {
    const page = await context.newPage();
    for (let id = waiting.shift(); id; id = waiting.shift()) {
      await page.goto(`${origin}/embed/${id}?theme=dark`);
      await page.locator(`[data-embed="${id}"]`).waitFor();
      await page.addStyleTag({
        content: `header button, [data-playback], [aria-label="Execution"] > :first-child, .canvas-tool,
          [aria-label="Zoom"], .pointer-events-none[role="status"], [role="group"]:has(> [aria-pressed]),
          nextjs-portal { display: none !important }
          header { padding: 14px 24px !important } h1 { font-size: 34px !important }
          [aria-label="Execution"] p { font-size: 21px !important } .stage-views { zoom: var(--z, 1) }`,
      });
      await page.locator('input[type="range"][aria-label^="Execution timeline"]').evaluate((el) => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        set.call(el, Math.round(el.max * 0.6));
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
      // As large as the drawing fits.
      await page.evaluate(() => {
        const box = document.querySelector(".stage-views:not(.border-t)")?.parentElement;
        if (!box) return;
        for (const zoom of [1.9, 1.7, 1.5, 1.3, 1.15, 1, 0.9, 0.8]) {
          box.style.setProperty("--z", zoom);
          if (box.scrollHeight <= box.clientHeight && box.scrollWidth <= box.clientWidth) break;
        }
      });
      await page.waitForTimeout(500);
      await page.screenshot({ path: `public/og/${id}.jpg`, type: "jpeg", quality: 78 });
    }
    await page.close();
  }),
);

const page = await context.newPage();
await page.goto(origin, { waitUntil: "networkidle" });
await page.addStyleTag({ content: "nextjs-portal { display: none }" });
await page.screenshot({ path: "public/og/home.jpg", type: "jpeg", quality: 80 });

const svg = await readFile("src/app/icon.svg", "utf8");
/** Systems cut maskable icons into their own shape, so the drawing keeps a distance. */
const draw = async (path, size, padding, rounded) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<body style="margin:0;background:${rounded ? "transparent" : "#090e1a"}"><div style="padding:${padding}px">${svg
      .replace(
        "<svg",
        `<svg width="${size - 2 * padding}" height="${size - 2 * padding}" style="display:block"`,
      )
      .replace('rx="7"', rounded ? 'rx="7"' : 'rx="0"')}</div></body>`,
  );
  await writeFile(path, await page.screenshot({ omitBackground: true }));
};
await draw("public/icons/192.png", 192, 0, true);
await draw("public/icons/512.png", 512, 0, true);
await draw("public/icons/maskable-512.png", 512, 64, false);
await draw("src/app/apple-icon.png", 180, 14, false);
await browser.close();
console.log(`${ids.length + 1} previews and 4 icons written.`);
