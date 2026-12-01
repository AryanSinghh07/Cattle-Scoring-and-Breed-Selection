import { expect, test, type Page } from "@playwright/test";

// Read-only checks of the live site: nothing is signed in or saved.

const API_URL = process.env.API_URL?.replace(/\/$/, "");
const BREAK = process.env.SITE_CHECK_BREAK === "true";

/** Open a page and fail on a non-OK response or any page error. */
async function open(page: Page, path: string) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const res = await page.goto(path, { waitUntil: "networkidle" });
  expect(res?.status(), `HTTP status of ${path}`).toBeLessThan(400);
  return errors;
}

test("home page (English)", async ({ page }) => {
  const errors = await open(page, "/en");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Analyze my animal" }).first()).toBeVisible();
  expect(errors, "page errors").toEqual([]);
});

test("home page (Hindi)", async ({ page }) => {
  const errors = await open(page, "/hi");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/[ऀ-ॿ]/);
  expect(errors, "page errors").toEqual([]);
});

test("analyze page", async ({ page }) => {
  const errors = await open(page, "/en/analyze");
  await expect(page.getByRole("heading", { name: "Take photos", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Analyze photo" })).toBeVisible();
  expect(errors, "page errors").toEqual([]);
});

test("breed guide", async ({ page }) => {
  const errors = await open(page, "/en/breeds/gir");
  await expect(page.getByRole("heading", { name: "Gir", level: 1 })).toBeVisible();
  expect(errors, "page errors").toEqual([]);
});

test("health help", async ({ page }) => {
  const errors = await open(page, "/en/health");
  await expect(page.getByRole("link", { name: "Call 1962" })).toBeVisible();
  expect(errors, "page errors").toEqual([]);
});

test("API is up and its models are loaded", async ({ request }, info) => {
  test.skip(!API_URL, "API_URL not set");
  test.skip(info.project.name !== "desktop", "checked once");
  const res = await request.get(`${API_URL}/health`, { timeout: 90_000 }); // the free host may need a cold start
  expect(res.status(), "API /health status").toBe(200);
  const body = await res.json();
  expect(body.status, "API health").toBe("ok");
});

// Only when the workflow is run with "break": proves a failure opens an issue.
test("deliberately broken page (test run only)", async ({ page }, info) => {
  test.skip(!BREAK, "only with SITE_CHECK_BREAK=true");
  test.skip(info.project.name !== "desktop", "checked once");
  // Fail on purpose whatever the host does with unknown pages (some answer them with 200).
  await page.goto("/en");
  expect(false, "Deliberate failure (break=true): this run tests the automatic issue").toBe(true);
});
