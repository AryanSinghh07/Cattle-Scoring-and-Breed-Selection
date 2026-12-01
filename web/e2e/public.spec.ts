import { expect, isPhone, test } from "./test";

// Pages anyone can open without signing in.

test("home page in English and Hindi", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Analyze my animal" }).first()).toBeVisible();
  await page.goto("/hi");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/[ऀ-ॿ]/); // Devanagari
});

test("root redirects to a language", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/(en|hi)$/);
});

test("breed guide: list, compare table and a breed page", async ({ page }) => {
  await page.goto("/en/breeds");
  await expect(page.getByRole("heading", { name: "Breed guide", level: 1 })).toBeVisible();
  await expect(page.getByRole("table")).toBeVisible();
  await page.getByRole("link", { name: /^Gir/ }).first().click();
  await expect(page).toHaveURL(/\/en\/breeds\/gir$/);
  await expect(page.getByRole("heading", { name: "Gir", level: 1 })).toBeVisible();
  await expect(page.getByText("Read the NDDB article")).toBeVisible();
});

test("health help: search and open a condition", async ({ page }) => {
  await page.goto("/en/health");
  await expect(page.getByRole("link", { name: "Call 1962" })).toHaveAttribute("href", "tel:1962");
  await page.getByRole("searchbox").fill("udder");
  await expect(page.getByText("1 problem", { exact: true })).toBeVisible(); // #68: singular
  await page.getByRole("heading", { name: "Mastitis (udder infection)" }).click();
  await expect(page.getByText("Throw away the milk for at least 4 days")).toBeVisible();
});

test("photo guide, FAQ and About", async ({ page }) => {
  await page.goto("/en/guide");
  await expect(page.getByRole("heading", { name: "Photo guide", level: 1 })).toBeVisible();
  await page.goto("/en/faq");
  await page.getByText("Do I need the printed marker?").click();
  await expect(page.getByText("Without it you still get a score.")).toBeVisible();
  await page.goto("/en/about");
  await expect(page.getByRole("heading", { name: "About Gopalan AI", level: 1 })).toBeVisible();
});

test("main navigation reaches the help page", async ({ page }) => {
  await page.goto("/en");
  const nav = isPhone(page) ? page.locator("nav").last() : page.locator("header nav");
  await nav.getByRole("link", { name: "Help" }).click();
  await expect(page).toHaveURL(/\/en\/help$/);
  await expect(page.getByRole("heading", { name: "Help & support", level: 1 })).toBeVisible();
});

test("an unknown page shows not found", async ({ page, errors }) => {
  const res = await page.goto("/en/no-such-page");
  expect(res?.status()).toBe(404);
  errors.length = 0; // the browser logs the 404 itself; that's expected here
});

test("robots.txt and sitemap.xml for search engines", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://gopalanai.netlify.app/sitemap.xml");
  expect(robots).toContain("Disallow: /*/account");
  expect(robots).toContain("Disallow: /*/reset-password");
  const res = await request.get("/sitemap.xml");
  expect(res.headers()["content-type"]).toContain("xml");
  const xml = await res.text();
  for (const url of ["/en/breeds/gir", "/hi/breeds/gir", "/en/health", "/hi/faq"]) expect(xml).toContain(`https://gopalanai.netlify.app${url}</loc>`);
  expect(xml).toContain('hreflang="hi"');
  expect(xml).not.toContain("/account");
});

test("pages declare their English/Hindi versions and canonical address", async ({ request }) => {
  const res = await request.get("/hi/breeds/gir");
  const link = res.headers()["link"] ?? "";
  expect(link).toContain('<https://gopalanai.netlify.app/hi/breeds/gir>; rel="canonical"');
  expect(link).toContain('<https://gopalanai.netlify.app/en/breeds/gir>; rel="alternate"; hreflang="en"');
  expect(link).toContain('<https://gopalanai.netlify.app/hi/breeds/gir>; rel="alternate"; hreflang="hi"');
  expect(link).toContain('hreflang="x-default"');
});

test("buffalo breed photos with credits (#86)", async ({ page }) => {
  await page.goto("/en/breeds/toda");
  await expect(page.getByRole("img", { name: "Toda" })).toBeVisible();
  await expect(page.getByText("Photo: Timothy A. Gonsalves, Wikimedia Commons")).toBeVisible();
  await expect(page.getByRole("link", { name: "CC BY-SA 4.0" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0");
  await page.goto("/en/breeds/nili-ravi");
  await expect(page.getByRole("img", { name: "Nili-Ravi" })).toBeVisible();
  await expect(page.getByText("Photo: Gowandi, Flickr")).toBeVisible();
  await expect(page.getByRole("link", { name: "Public domain" })).toHaveAttribute("href", "https://creativecommons.org/publicdomain/mark/1.0/");
});

test("Install app button opens the browser's install dialog (#111)", async ({ page }) => {
  await page.goto("/en");
  await page.waitForLoadState("networkidle"); // the install listener is set up after hydration
  const phone = isPhone(page);
  // before the browser offers installing: phones get the menu tip (not the download arrow), computers nothing
  const tip = page.getByText("open Chrome's ⋮ menu");
  if (phone) await expect(tip).toBeVisible();
  else await expect(tip).toHaveCount(0);

  // Chrome's offer, as the browser would send it
  await page.evaluate(() => {
    const e = new Event("beforeinstallprompt") as Event & Record<string, unknown>;
    e.prompt = async () => { (window as unknown as Record<string, unknown>).__prompted = true; };
    e.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(e);
  });
  const button = page.getByRole("button", { name: "Install app" });
  await button.click();
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).__prompted)).toBe(true);
  await expect(button).toHaveCount(0); // installed: the home page hides it

  const manifest = await (await page.request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ id: "/", scope: "/", start_url: "/", display: "standalone" });
});
