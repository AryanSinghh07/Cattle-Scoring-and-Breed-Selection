import path from "node:path";
import { expect, isPhone, signIn, test } from "./test";

const PHOTO = path.join(__dirname, "..", "public", "images", "example-cow.jpg");

/** Upload the side photo, analyze, accept the points and reach the result. */
async function analyzePhoto(page: import("@playwright/test").Page) {
  await page.goto("/en/analyze");
  await page.waitForLoadState("networkidle");
  await page.locator('input[type="file"]').first().setInputFiles(PHOTO);
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await page.getByRole("button", { name: "Looks good" }).click();
  await expect(page.getByRole("heading", { name: "Body condition" }).first()).toBeVisible();
}

test("analyze a photo without an account", async ({ page, backend }) => {
  await analyzePhoto(page);
  await expect(page.getByText("Sign in to save this result")).toBeVisible();
  expect(backend.calls).toContain("POST API /analyze");
});

test("wrong password is refused", async ({ page, errors }) => {
  await page.goto("/en/sign-in");
  await page.waitForLoadState("networkidle");
  await page.locator('input[type="email"]').fill("farmer@e2e.test");
  await page.locator('input[autocomplete="current-password"]').fill("not-the-password");
  await page.locator('button[type="submit"]').click();
  await expect(page.getByText("Email or password is wrong.")).toBeVisible();
  errors.length = 0; // the browser logs the 400 from the sign-in request
});

test("sign in, analyze and save to an animal", async ({ page, backend }) => {
  await signIn(page, "/en/analyze");
  await analyzePhoto(page);
  await page.getByLabel("Save to").selectOption({ label: "Gauri · Cow" });
  await page.getByRole("button", { name: "Save result" }).click();
  await expect(page.getByText("Saved to Gauri.")).toBeVisible();
  expect(backend.tables.analyses).toHaveLength(1);
  expect(backend.tables.analyses[0].animal_id).toBe(backend.tables.animals[0].id);
});

test("add a reminder and mark it done", async ({ page, backend }) => {
  await signIn(page, "/en/reminders");
  await page.getByRole("button", { name: "+ Add reminder" }).click();
  await page.getByRole("button", { name: "Other", exact: true }).click();
  const d = new Date(Date.now() + 86_400_000);
  const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  await page.getByLabel("Date", { exact: true }).fill(ymd);
  await page.getByLabel("Time", { exact: true }).fill("08:30");
  await page.getByRole("textbox", { name: "What" }).fill("E2E: check water trough");
  // #67: a non-feeding reminder starts as "Once"; feeding starts as "Every day"
  await expect(page.getByLabel(/^Repeat/)).toHaveValue("none");
  await page.getByRole("button", { name: "Feeding", exact: true }).click();
  await expect(page.getByLabel(/^Repeat/)).toHaveValue("daily");
  await page.getByRole("button", { name: "Other", exact: true }).click();
  await expect(page.getByLabel(/^Repeat/)).toHaveValue("none");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const item = page.locator("li", { hasText: "E2E: check water trough" });
  await expect(item).toBeVisible();
  expect(backend.tables.reminders).toHaveLength(1);
  await item.getByRole("button", { name: "Mark done" }).click();
  await expect(item).toHaveCount(0);
  expect(backend.tables.reminders[0].done_at).toBeTruthy();
});

test("raise a question and see the team's reply", async ({ page, backend }) => {
  await signIn(page, "/en/help/new");
  await page.getByLabel("Score looks wrong").check();
  await page.getByRole("textbox", { name: "Short title" }).fill("E2E: score looks too low");
  await page.getByRole("textbox", { name: "Your message" }).fill("The cow looks healthy but scored low.");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page).toHaveURL(/\/en\/help\/[0-9a-f-]{36}$/);
  await expect(page.locator("ol").getByText("The cow looks healthy but scored low.")).toBeVisible();
  await expect(page.getByText("Waiting for reply")).toBeVisible();

  const ticketId = page.url().split("/").pop()!;
  backend.staffReply(ticketId, "Thanks, we will check the photo.");
  await page.goto("/en/help");
  await expect(page.getByText("New reply", { exact: true })).toBeVisible();
  if (!isPhone(page)) await expect(page.locator("header nav a[href='/en/help'] span.rounded-full")).toContainText("1");
  await page.getByRole("link", { name: /E2E: score looks too low/ }).click();
  await expect(page.locator("ol").getByText("Thanks, we will check the photo.")).toBeVisible();
  await expect.poll(() => backend.tables.tickets[0].user_unread).toBe(false); // opening it marks it read
});

test("help pages need an account", async ({ page }) => {
  await page.goto("/en/help/new");
  await expect(page).toHaveURL(/\/en\/sign-in\?next=/);
});
