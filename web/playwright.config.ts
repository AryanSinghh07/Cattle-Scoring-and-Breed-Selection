import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests (#38). The site is built against fake Supabase/API hosts
 * (e2e/build.mjs) and every request to them is answered inside the test by
 * e2e/fake-backend.ts, so the tests need no secrets and touch no real data.
 *
 *   npm run test:e2e                      build + run (bundled Chromium)
 *   PW_CHANNEL=msedge npm run test:e2e    use the installed Edge instead
 */
const PORT = 3100;
const channel = process.env.PW_CHANNEL || undefined;

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.spec\.ts$/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 }, channel } },
    { name: "phone", use: { ...devices["Pixel 7"], channel } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/en`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
