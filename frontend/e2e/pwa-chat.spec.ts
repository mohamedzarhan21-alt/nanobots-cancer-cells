import { expect, test } from "@playwright/test";

test.describe("icon and web app", () => {
  test("the page links the icon set and a valid manifest", async ({ page, request }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/site.webmanifest");
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/icons/apple-touch-icon.png");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#0B1538");

    const manifest = await (await request.get("/site.webmanifest")).json();
    expect(manifest.name).toBe("Nanobots and Cancer Cells");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");
    const purposes = manifest.icons.map((icon: { purpose: string; sizes: string }) => `${icon.purpose}:${icon.sizes}`);
    expect(purposes).toEqual(expect.arrayContaining(["any:192x192", "any:512x512", "maskable:192x192", "maskable:512x512"]));
    for (const icon of manifest.icons as { src: string; type: string }[]) {
      const response = await request.get(icon.src);
      expect(response.status(), icon.src).toBe(200);
      expect(response.headers()["content-type"]).toContain("image/png");
    }
    for (const path of ["/favicon.ico", "/icons/favicon.svg", "/icons/apple-touch-icon.png"]) {
      expect((await request.get(path)).status(), path).toBe(200);
    }
  });

  test("the icon is the brand mark and a watermark sits in the bottom-right corner", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".brand__icon")).toHaveAttribute("src", "/icons/icon-64.png");
    const mark = page.locator(".watermark");
    await expect(mark).toBeVisible();
    const box = (await mark.boundingBox())!;
    const view = page.viewportSize()!;
    expect(view.width - (box.x + box.width)).toBeLessThan(30);
    expect(view.height - (box.y + box.height)).toBeLessThan(30);
    expect(await mark.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
  });

  test("the service worker installs and the app opens offline", async ({ page, context }) => {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload();
    await page.waitForLoadState("load");
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("See where the cancer is in a lung scan");
    await context.setOffline(false);
  });
});

test("desktop top bar has an Install app button that explains the steps", async ({ page }) => {
  await page.goto("/");
  await page.locator(".topbar__tools").getByRole("button", { name: "Install app" }).click();
  const dialog = page.getByRole("dialog", { name: "Install the app" });
  await expect(dialog.getByText("On a computer (Chrome or Edge)")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test.describe("phone", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
  });

  test("the install button is in the phone menu and explains the steps when there is no browser prompt", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).tap();
    const install = page.locator(".topbar__mobile").getByRole("button", { name: "Install app" });
    await expect(install).toBeVisible();
    const box = (await install.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    await install.tap();
    const dialog = page.getByRole("dialog", { name: "Install the app" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("On Android (Chrome or Edge)")).toBeVisible();
    await expect(dialog.getByRole("listitem")).toHaveCount(3);
    await dialog.getByRole("button", { name: "Got it" }).tap();
    await expect(dialog).toHaveCount(0);
  });

  test("content stays clear of the status bar and gesture bar (safe areas)", async ({ page }) => {
    await page.goto("/");
    await page.addStyleTag({ content: ":root{--safe-top:32px;--safe-bottom:24px;--safe-left:0px;--safe-right:0px}" });
    const bar = (await page.locator(".topbar").boundingBox())!;
    expect(bar.y).toBeGreaterThanOrEqual(32);
    const fab = (await page.locator(".chat-fab").boundingBox())!;
    expect(844 - (fab.y + fab.height)).toBeGreaterThanOrEqual(24);
    const mark = (await page.locator(".watermark").boundingBox())!;
    expect(844 - (mark.y + mark.height)).toBeGreaterThanOrEqual(24);
    await page.getByRole("button", { name: "Menu" }).tap();
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });

  test("chat and watermark fit a phone screen", async ({ page }) => {
    await page.goto("/");
    const overflowBefore = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflowBefore).toBeLessThanOrEqual(1);
    await page.getByRole("button", { name: "Ask Nano" }).tap();
    const chat = page.getByRole("dialog", { name: /Nano, your site assistant/ });
    await expect(chat).toBeVisible();
    const box = (await chat.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(box.y + box.height).toBeLessThanOrEqual(844);
    await chat.getByRole("button", { name: "How do I start?" }).tap();
    await expect(chat.getByText(/FAKE-AI answer/)).toBeVisible({ timeout: 10000 });
    const overflowAfter = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflowAfter).toBeLessThanOrEqual(1);
  });
});
