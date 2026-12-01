import { defineConfig, devices } from "@playwright/test";

/**
 * Live-site check (#38): a few read-only checks against the deployed site,
 * run on a schedule by .github/workflows/site-check.yml. On failure the
 * workflow opens or updates a GitHub issue.
 *
 *   SITE_URL=https://… [API_URL=https://…] npx playwright test -c e2e-live/playwright.live.config.ts
 */
const SITE_URL = process.env.SITE_URL;
if (!SITE_URL) throw new Error("Set SITE_URL to the site to check, e.g. https://gopalanai.netlify.app");

export default defineConfig({
  testDir: ".",
  testMatch: /.*\.spec\.ts$/,
  retries: 1, // one retry so a single network blip doesn't open an issue
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["json", { outputFile: "../site-check-results.json" }]],
  use: {
    baseURL: SITE_URL.replace(/\/$/, ""),
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 }, channel: process.env.PW_CHANNEL || undefined } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: process.env.PW_CHANNEL || undefined } },
  ],
  outputDir: "../test-results-live",
});
