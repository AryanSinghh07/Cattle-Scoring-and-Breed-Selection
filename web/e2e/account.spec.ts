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
  const item = page.locator("li", { hasText: "E2E: check water trough", has: page.getByRole("button", { name: "Mark done" }) });
  await expect(item).toBeVisible();
  expect(backend.tables.reminders).toHaveLength(1);
  await item.getByRole("button", { name: "Mark done" }).click();
  await expect(item).toHaveCount(0);
  expect(backend.tables.reminders[0].done_at).toBeTruthy();

  // #96: a message confirms it, the history shows it, and Undo takes it back
  const notice = page.getByRole("status").filter({ hasText: "Done: E2E: check water trough" });
  await expect(notice).toContainText("This reminder is complete.");
  const history = page.locator("section", { has: page.getByRole("heading", { name: /Done recently/ }) });
  await expect(history.getByText("E2E: check water trough")).toBeVisible();
  expect(backend.tables.reminder_log).toHaveLength(1);
  await notice.getByRole("button", { name: "Undo" }).click();
  await expect(item).toBeVisible();
  await expect(notice).toHaveCount(0);
  await expect(history).toHaveCount(0);
  expect(backend.tables.reminders[0].done_at).toBeNull();
  expect(backend.tables.reminder_log).toHaveLength(0);

  // done again, then "Add the next one" opens the form filled in from it
  await item.getByRole("button", { name: "Mark done" }).click();
  await notice.getByRole("button", { name: "+ Add the next one" }).click();
  await expect(page.getByRole("textbox", { name: "What" })).toHaveValue("E2E: check water trough");
  await page.getByRole("button", { name: "Cancel" }).click();
});

test("a repeating reminder moves to its next date and says so", async ({ page, backend }) => {
  const due = new Date(Date.now() + 3_600_000);
  backend.tables.reminders.push({
    id: "00000000-0000-4000-8000-0000000000f1", owner_id: "00000000-0000-4000-8000-0000000000e2", animal_id: null,
    kind: "feeding", title: "E2E: morning feed", notes: null, due_at: due.toISOString(), repeat: "daily", repeat_days: null,
    alarm_minutes: 0, done_at: null, last_done_at: null,
  });
  await signIn(page, "/en/reminders");
  const item = page.locator("li", { hasText: "E2E: morning feed", has: page.getByRole("button", { name: "Mark done" }) });
  await item.getByRole("button", { name: "Mark done" }).click();
  const notice = page.getByRole("status").filter({ hasText: "Done: E2E: morning feed" });
  await expect(notice).toContainText("Next: "); // the exact day is checked on the data below
  await expect(item).toContainText("Last done");
  await expect(notice.getByRole("button", { name: "+ Add the next one" })).toHaveCount(0);
  expect(new Date(String(backend.tables.reminders[0].due_at)).getTime()).toBe(due.getTime() + 86_400_000);
});

test("raise a question and see the team's reply", async ({ page, backend }) => {
  await signIn(page, "/en/help/new");
  await page.getByLabel("Score looks wrong").check();
  await page.getByRole("textbox", { name: "Short title" }).fill("E2E: score looks too low");
  await page.getByRole("textbox", { name: "Your message" }).fill("The cow looks healthy but scored low.");
  // #99: attach a photo; it shows as a preview before sending
  await page.getByTestId("photo-input").setInputFiles(PHOTO);
  await expect(page.getByRole("img", { name: "Photo 1" })).toBeVisible();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page).toHaveURL(/\/en\/help\/[0-9a-f-]{36}$/);
  await expect(page.locator("ol").getByText("The cow looks healthy but scored low.")).toBeVisible();
  await expect(page.locator("ol").getByRole("img", { name: "Photo 1" })).toBeVisible();
  expect(backend.files).toHaveLength(1);
  expect(backend.files[0]).toMatch(/^ticket-photos\/00000000-0000-4000-8000-0000000000e2\/[0-9a-f-]{36}\/0\.jpg$/);
  expect(backend.tables.ticket_messages[0].attachments).toEqual([backend.files[0].replace("ticket-photos/", "")]);
  await expect(page.getByText("Waiting for reply")).toBeVisible();

  const ticketId = page.url().split("/").pop()!;
  backend.staffReply(ticketId, "Thanks, we will check the photo.");
  await page.goto("/en/help");
  await expect(page.getByText("New reply", { exact: true })).toBeVisible();
  if (!isPhone(page)) await expect(page.locator("header nav a[href='/en/help'] span.rounded-full")).toContainText("1");
  await page.getByRole("link", { name: /E2E: score looks too low/ }).click();
  await expect(page.locator("ol").getByText("Thanks, we will check the photo.")).toBeVisible();
  await expect.poll(() => backend.tables.tickets[0].user_unread).toBe(false); // opening it marks it read

  // a reply can be just a photo
  await page.getByTestId("photo-input").setInputFiles(PHOTO);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("ol > li")).toHaveCount(3);
  await expect(page.locator("ol > li").last().getByRole("img", { name: "Photo 1" })).toBeVisible();
  expect(backend.files).toHaveLength(2);
});

test("account: my farm, username and address (#100)", async ({ page, backend, errors }) => {
  backend.tables.profiles.push({ id: "00000000-0000-4000-8000-0000000000b2", full_name: "Other", username: "taken_name", language: "en", role: "farmer" });
  await signIn(page, "/en/account");

  const farm = page.locator("section", { has: page.getByRole("heading", { name: "My farm" }) });
  await expect(farm.getByText("Animals", { exact: true })).toBeVisible();
  await expect(farm).toContainText("Gir · 1");

  const profile = page.locator("form", { has: page.getByRole("heading", { name: "Profile" }) });
  const username = profile.getByLabel("Username (optional)");
  await username.fill("Taken Name");
  await expect(username).toHaveValue("taken_name");
  await profile.getByRole("button", { name: "Save" }).click();
  await expect(profile.getByRole("alert")).toContainText("already taken");
  // the browser logs the 409 from the refused save; that is expected here
  errors.splice(0, errors.length, ...errors.filter((e) => !e.includes("409")));
  await username.fill("raju_farm");
  await profile.getByRole("button", { name: "Save" }).click();
  await expect(profile.getByRole("button", { name: "Saved" })).toBeVisible();
  expect(backend.tables.profiles[0].username).toBe("raju_farm");

  const address = page.locator("form", { has: page.getByRole("heading", { name: "Address" }) });
  await address.getByLabel("Village / town").fill("Rampur");
  await address.getByLabel("District").fill("Hisar");
  await address.getByLabel("State").selectOption({ label: "Haryana" });
  await address.getByLabel("PIN code").fill("01234a");
  await expect(address.getByLabel("PIN code")).toHaveValue("01234");
  await address.getByRole("button", { name: "Save" }).click();
  await expect(address.getByRole("alert")).toContainText("6 digits");
  await address.getByLabel("PIN code").fill("125001");
  await address.getByRole("button", { name: "Save" }).click();
  await expect(address.getByRole("button", { name: "Saved" })).toBeVisible();
  expect(backend.tables.profiles[0]).toMatchObject({ village: "Rampur", district: "Hisar", state: "haryana", pin_code: "125001" });
});

test("forgot password sends a reset link (#101)", async ({ page, backend }) => {
  await page.goto("/en/sign-in");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/en\/forgot-password$/);
  await page.waitForLoadState("networkidle");
  // the sign-in page stays in the DOM (hidden) after navigating, so look up visible fields by role
  await page.getByRole("textbox", { name: "Email" }).fill("not-an-email");
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await page.getByRole("textbox", { name: "Email" }).fill("farmer@e2e.test");
  await page.getByRole("button", { name: "Send link" }).click();
  await expect(page.getByRole("status").filter({ hasText: "farmer@e2e.test" })).toBeVisible();
  expect(backend.recoveries).toEqual(["farmer@e2e.test"]);
  expect(backend.calls.some((c) => c.startsWith("POST /auth/v1/recover") && c.includes("reset-password"))).toBe(true);
});

test("the reset link lets you set a new password (#101)", async ({ page, backend }) => {
  await page.goto(`/en/reset-password${backend.recoveryHash()}`);
  await expect(page.getByText("For farmer@e2e.test")).toBeVisible();
  await page.getByLabel("New password", { exact: true }).fill("new-password-1");
  await page.getByLabel("Repeat the new password").fill("new-password-2");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("The two new passwords are not the same.")).toBeVisible();
  await page.getByLabel("Repeat the new password").fill("new-password-1");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("Your password is changed")).toBeVisible();
  expect(backend.authUpdates).toEqual([expect.objectContaining({ password: "new-password-1" })]);
});

test("an old reset link says it expired (#101)", async ({ page }) => {
  await page.goto("/en/reset-password");
  await expect(page.getByText("This link has expired")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("link", { name: "Send a new link" })).toBeVisible();
});

test("account: change password and email (#101)", async ({ page, backend, errors }) => {
  await signIn(page, "/en/account");
  const pw = page.locator("form", { has: page.getByRole("heading", { name: "Change password" }) });
  await pw.getByLabel("Current password").fill("wrong-password");
  await pw.getByLabel("New password", { exact: true }).fill("brand-new-pass");
  await pw.getByLabel("Repeat the new password").fill("brand-new-pass");
  await pw.getByRole("button", { name: "Change password" }).click();
  await expect(pw.getByRole("alert")).toContainText("current password is wrong");
  errors.splice(0, errors.length, ...errors.filter((e) => !e.includes("400"))); // the refused check is logged by the browser
  expect(backend.authUpdates).toHaveLength(0);
  await pw.getByLabel("Current password").fill("e2e-password");
  await pw.getByRole("button", { name: "Change password" }).click();
  await expect(pw.getByRole("status")).toContainText("Password changed.");
  expect(backend.authUpdates).toEqual([expect.objectContaining({ password: "brand-new-pass" })]);

  const mail = page.locator("form", { has: page.getByRole("heading", { name: "Change email" }) });
  await mail.getByLabel("New email").fill("FARMER@e2e.test");
  await mail.getByRole("button", { name: "Change email" }).click();
  await expect(mail.getByRole("alert")).toContainText("already your email");
  await mail.getByLabel("New email").fill("new-farmer@e2e.test");
  await mail.getByRole("button", { name: "Change email" }).click();
  await expect(mail.getByRole("status")).toContainText("farmer@e2e.test and new-farmer@e2e.test");
  expect(backend.authUpdates.at(-1)).toMatchObject({ email: "new-farmer@e2e.test" });
});

test("delete account, then recover it within 30 days (#102)", async ({ page, backend, errors }) => {
  await signIn(page, "/en/account");
  const zone = page.locator("section", { has: page.getByRole("heading", { name: "Delete my account" }) });
  await zone.getByRole("button", { name: "Delete my account…" }).click();
  await zone.getByLabel("Current password").fill("e2e-password");
  await zone.getByLabel("Type DELETE to confirm").fill("delet");
  await zone.getByRole("button", { name: "Delete my account" }).click();
  await expect(zone.getByRole("alert")).toContainText("Type DELETE");
  await zone.getByLabel("Type DELETE to confirm").fill("delete");
  await zone.getByLabel("Current password").fill("wrong");
  await zone.getByRole("button", { name: "Delete my account" }).click();
  await expect(zone.getByRole("alert")).toContainText("current password is wrong");
  errors.splice(0, errors.length, ...errors.filter((e) => !e.includes("400"))); // the refused password check
  expect(backend.tables.profiles[0].deletion_requested_at).toBeFalsy();

  await zone.getByLabel("Current password").fill("e2e-password");
  await zone.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL(/\/en\/sign-in\?deleted=1$/);
  await expect(page.getByText("Your account will be deleted in 30 days.")).toBeVisible();
  expect(backend.tables.profiles[0].deletion_requested_at).toBeTruthy();
  expect(backend.calls.some((c) => c.startsWith("POST /auth/v1/logout"))).toBe(true);

  // signing in again shows only the recovery screen, on every page
  await signIn(page, "/en/animals");
  const gate = page.getByRole("alertdialog");
  await expect(gate.getByRole("heading", { name: "Your account is set to be deleted" })).toBeVisible();
  const day = new Date(Date.now() + 30 * 86_400_000);
  await expect(gate).toContainText(new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(day));
  await expect(page.getByRole("heading", { name: "My animals" })).toHaveCount(0);
  await gate.getByRole("button", { name: "Recover my account" }).click();
  await expect(gate).toHaveCount(0);
  await expect(page.getByText("Gauri")).toBeVisible();
  expect(backend.tables.profiles[0].deletion_requested_at).toBeNull();
});

test("help pages need an account", async ({ page }) => {
  await page.goto("/en/help/new");
  await expect(page).toHaveURL(/\/en\/sign-in\?next=/);
});
