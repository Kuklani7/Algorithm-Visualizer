import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/** Runs against a production build, so that what is tested is what would be deployed. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  timeout: process.env.CI ? 90_000 : 30_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1366, height: 768 },
    baseURL: `http://localhost:${PORT}`,
    // Uses the installed Chrome. In CI, Playwright's own Chromium has to be installed first.
    channel: process.env.CI ? undefined : "chrome",
    // Pages kept by a service worker would hide what the server sends. tests/e2e/pwa.spec.ts allows it.
    serviceWorkers: "block",
    // The tour is offered to new visitors. Tests of the tour remove this key.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: `http://localhost:${PORT}`,
          localStorage: [{ name: "algoscope-tour", value: "seen" }],
        },
      ],
    },
    actionTimeout: 10_000,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    // E2E_BUILT=1 tests the build that exists already.
    command: `${process.env.E2E_BUILT ? "" : "npm run build && "}npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 240_000,
    reuseExistingServer: false,
  },
});
