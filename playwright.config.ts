import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/** Runs against a production build, so that what is tested is what would be deployed. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1366, height: 768 },
    baseURL: `http://localhost:${PORT}`,
    // Uses the installed Chrome. In CI, Playwright's own Chromium has to be installed first.
    channel: process.env.CI ? undefined : "chrome",
  },
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 240_000,
    reuseExistingServer: false,
  },
});
