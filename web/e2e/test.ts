import { test as base, expect, type Page } from "@playwright/test";
import { FakeBackend, TEST_USER } from "./fake-backend";

/**
 * Every test gets:
 *  - `backend`: a fresh fake Supabase + API (installed before the first page load)
 *  - a console/page-error check: any browser error fails the test
 */
export const test = base.extend<{ backend: FakeBackend; errors: string[] }>({
  backend: [async ({ page }, use) => {
    const backend = new FakeBackend();
    await backend.install(page);
    await use(backend);
  }, { auto: true }],
  errors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`page error: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
    await use(errors);
    expect(errors, "browser errors during the test").toEqual([]);
  }, { auto: true }],
});

export { expect };

/** Is this the phone project (bottom navigation instead of the header links)? */
export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1000) < 768;

/** Sign in as the fake user and land on `next`. */
export async function signIn(page: Page, next = "/en") {
  await page.goto(`/en/sign-in?next=${encodeURIComponent(next)}`);
  await page.waitForLoadState("networkidle"); // let the form hydrate before typing
  await page.locator('input[type="email"]').fill(TEST_USER.email);
  await page.locator('input[autocomplete="current-password"]').fill(TEST_USER.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => u.pathname + u.search === next || u.pathname === next);
}
