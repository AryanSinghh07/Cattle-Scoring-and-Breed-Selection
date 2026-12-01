import type { Locator } from "@playwright/test";
import { expect, test } from "./test";

/** The fake camera can take a while to start when many browsers run at once (#82). */
async function waitLive(camera: Locator) {
  await expect.poll(() => camera.locator("video").evaluate((v: HTMLVideoElement) => v.videoWidth), { timeout: 30_000 }).toBeGreaterThan(0);
  await expect(camera.getByRole("button", { name: /Take photo|फ़ोटो लें/ })).toBeEnabled({ timeout: 30_000 });
}

// Chromium's fake camera (a moving test pattern) stands in for a real one.
test.use({
  launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
  permissions: ["camera"],
});

test("live camera: guide, take a photo, use it and analyze", async ({ page }) => {
  await page.goto("/en/analyze");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Live camera with guide" }).click();

  const camera = page.getByRole("dialog", { name: "Side view photo" });
  await expect(camera).toBeVisible();
  await waitLive(camera);
  await expect(camera.getByText(/Fit the whole animal, nose to tail/)).toBeVisible();

  await camera.getByRole("button", { name: "Take photo" }).click();
  await camera.getByRole("button", { name: "Use photo" }).click();
  await expect(camera).toHaveCount(0);

  // the shot fills the side slot and goes through the normal analysis
  await expect(page.getByRole("img", { name: "Side view" })).toBeVisible();
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await page.getByRole("button", { name: "Looks good" }).click();
  await expect(page.getByRole("heading", { name: "Body condition" }).first()).toBeVisible();
});

test("live camera: retake, and Escape closes it and releases the camera", async ({ page }) => {
  await page.goto("/en/analyze");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Live camera with guide" }).click();
  const camera = page.getByRole("dialog", { name: "Side view photo" });
  await waitLive(camera);
  await camera.getByRole("button", { name: "Take photo" }).click();
  await camera.getByRole("button", { name: "Retake" }).click();
  await expect(camera.getByRole("button", { name: "Take photo" })).toBeEnabled();

  // keep a handle on the stream to check it is stopped after closing
  await camera.locator("video").evaluate((v: HTMLVideoElement) => { (window as unknown as { __stream: MediaStream }).__stream = v.srcObject as MediaStream; });
  await page.keyboard.press("Escape");
  await expect(camera).toHaveCount(0);
  const live = await page.evaluate(() => (window as unknown as { __stream: MediaStream }).__stream.getTracks().map((t) => t.readyState));
  expect(live).toEqual(["ended"]);
});

test("live camera: blocked camera explains the fallback", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("denied", "NotAllowedError"));
  });
  await page.goto("/en/analyze");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Live camera with guide" }).click();
  const camera = page.getByRole("dialog", { name: "Side view photo" });
  await expect(camera.getByRole("alert")).toContainText("Camera access is blocked");
  await camera.getByRole("button", { name: "Close" }).last().click();
  await expect(camera).toHaveCount(0);
  // the normal photo box is still there to choose a photo instead
  await expect(page.locator('input[type="file"]').first()).toBeAttached();
});

test("live camera in Hindi", async ({ page }) => {
  await page.goto("/hi/analyze");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "गाइड के साथ लाइव कैमरा" }).click();
  await waitLive(page.getByRole("dialog"));
  await expect(page.getByRole("dialog")).toContainText("पूरा पशु");
});

test("live camera: the guide sits exactly over the camera picture", async ({ page }) => {
  await page.goto("/en/analyze");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Live camera with guide" }).click();
  const camera = page.getByRole("dialog", { name: "Side view photo" });
  await waitLive(camera);
  const guide = camera.locator("svg[viewBox='0 0 100 100']").locator("..");
  await expect(guide).toBeVisible();
  // the guide box has the camera picture's shape (shown whole, not cropped)
  const ratio = await camera.locator("video").evaluate((v: HTMLVideoElement) => v.videoWidth / v.videoHeight);
  const box = (await guide.boundingBox())!;
  expect(Math.abs(box.width / box.height - ratio)).toBeLessThan(0.02);
});

test("live camera: an upright picture asks to turn the phone for the side photo", async ({ page }) => {
  // an upright (portrait) camera picture, as from a phone held upright
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const c = document.createElement("canvas");
      c.width = 720; c.height = 1280;
      const ctx = c.getContext("2d")!;
      const draw = () => { ctx.fillStyle = "#3a6"; ctx.fillRect(0, 0, c.width, c.height); requestAnimationFrame(draw); };
      draw();
      return c.captureStream(15);
    };
  });
  await page.goto("/en/analyze");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Live camera with guide" }).click();
  await expect(page.getByRole("dialog").getByRole("status")).toContainText("Turn your phone sideways");
});
