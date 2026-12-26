import { expect, test, type Locator, type Page } from "@playwright/test";

import { ACCOUNTS, PASSWORD } from "./helpers";

const PHONES = [
  { name: "small 360x640", width: 360, height: 640 },
  { name: "common 390x844", width: 390, height: 844 },
  { name: "large 430x932", width: 430, height: 932 },
] as const;

const LANGUAGES = [
  { code: "en", open: "Ask Nano", dialog: /Nano, your site assistant/, newChat: "New chat", close: "Close the assistant" },
  { code: "ar", open: "اسأل نانو", dialog: /نانو، مساعد الموقع/, newChat: "محادثة جديدة", close: "أغلق المساعد" },
] as const;

const SAFE = { top: 32, bottom: 24, left: 0, right: 0 };

async function overflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

for (const phone of PHONES) {
  for (const language of LANGUAGES) {
    for (const webApp of [false, true]) {
      const label = `${phone.name} ${language.code} ${webApp ? "web app (with status bar and gesture bar)" : "browser"}`;
      test.describe(label, () => {
        test.use({
          viewport: { width: phone.width, height: phone.height },
          hasTouch: true,
          isMobile: true,
          userAgent:
            "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
        });

        test("Nano and its chat fit the screen", async ({ page }) => {
          await page.addInitScript((lang) => localStorage.setItem("nb.lang", lang), language.code);
          await page.goto("/");
          if (webApp) {
            await page.addStyleTag({
              content: `:root{--safe-top:${SAFE.top}px;--safe-bottom:${SAFE.bottom}px;--safe-left:${SAFE.left}px;--safe-right:${SAFE.right}px}`,
            });
          }
          const bottomGap = webApp ? SAFE.bottom : 0;
          expect(await overflow(page)).toBeLessThanOrEqual(1);

          // Nano wanders, but never leaves the screen or hides under the system bars.
          const roamer = page.locator(".roamer");
          for (let sample = 0; sample < 8; sample += 1) {
            const box = await boxOf(roamer);
            expect(box.x).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width).toBeLessThanOrEqual(phone.width);
            expect(box.y).toBeGreaterThanOrEqual(webApp ? SAFE.top : 0);
            expect(box.y + box.height).toBeLessThanOrEqual(phone.height - bottomGap);
            await page.waitForTimeout(900);
          }

          // The chat opens inside the screen with every control reachable.
          await page.getByRole("button", { name: language.open }).click({ force: true });
          const chat = page.getByRole("dialog", { name: language.dialog });
          await expect(chat).toBeVisible();
          const frame = await boxOf(chat);
          expect(frame.x).toBeGreaterThanOrEqual(0);
          expect(frame.x + frame.width).toBeLessThanOrEqual(phone.width);
          expect(frame.y).toBeGreaterThanOrEqual(webApp ? SAFE.top : 0);
          expect(frame.y + frame.height).toBeLessThanOrEqual(phone.height - bottomGap);

          const controls = [
            chat.getByRole("button", { name: language.newChat }),
            chat.getByRole("button", { name: language.close }),
            chat.getByRole("textbox"),
            chat.locator(".chat__form button[type=submit]"),
          ];
          for (const control of controls) {
            const box = await boxOf(control);
            expect(box.x).toBeGreaterThanOrEqual(frame.x - 0.5);
            expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
            expect(box.y + box.height).toBeLessThanOrEqual(frame.y + frame.height + 0.5);
          }
          for (const target of [chat.getByRole("button", { name: language.close }), chat.locator(".chat__form button[type=submit]")]) {
            const box = await boxOf(target);
            expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(36);
          }

          // The name stays readable (not cut to a few letters) and the chips stay in one row inside the window.
          const title = await boxOf(chat.locator(".chat__head strong"));
          expect(title.width).toBeGreaterThanOrEqual(36);
          const chips = chat.locator(".chat__chips");
          const chipsBox = await boxOf(chips);
          expect(chipsBox.width).toBeLessThanOrEqual(frame.width + 0.5);
          expect(chipsBox.height).toBeLessThan(64);

          // After a real answer the page is still not wider than the screen.
          await chat.getByRole("textbox").fill(language.code === "ar" ? "كيف أبدأ؟" : "How do I get in?");
          await chat.locator(".chat__form button[type=submit]").click();
          await expect(chat.locator(".chat__bubble--bot").nth(1)).toBeVisible({ timeout: 20_000 });
          expect(await overflow(page)).toBeLessThanOrEqual(1);
          const stillFits = await boxOf(chat);
          expect(stillFits.x + stillFits.width).toBeLessThanOrEqual(phone.width);
        });
      });
    }
  }
}

// Nano's pin and its reaction to a scan must also fit every phone.
for (const phone of PHONES) {
  for (const language of LANGUAGES) {
    test.describe(`feelings and pin: ${phone.name} ${language.code}`, () => {
      test.use({
        viewport: { width: phone.width, height: phone.height },
        hasTouch: true,
        isMobile: true,
        serviceWorkers: "block",
      });

      test("the speech bubble and the pin stay on screen and parking works", async ({ page }) => {
        await page.context().request.post("/api/auth/login", { data: { email: ACCOUNTS.user, password: PASSWORD } });
        await page.addInitScript((lang) => localStorage.setItem("nb.lang", lang), language.code);
        await page.goto("/simulation");
        await page.locator(".controls .btn--primary").tap();
        const bubble = page.locator(".nano-says");
        await expect(bubble).toBeVisible({ timeout: 30_000 });
        await expect(page.locator(".roamer .nano")).toHaveAttribute("data-mood", "crying");
        const text = await boxOf(bubble);
        expect(text.x).toBeGreaterThanOrEqual(0);
        expect(text.x + text.width).toBeLessThanOrEqual(phone.width);
        expect(text.y).toBeGreaterThanOrEqual(0);

        expect(await overflow(page)).toBeLessThanOrEqual(1);

        // The pin sits in the chat header with the other buttons, inside the window and easy to touch.
        await page.locator(".roamer .chat-fab").evaluate((button) => (button as HTMLElement).click());
        const chat = page.getByRole("dialog", { name: language.dialog });
        await expect(chat).toBeVisible();
        const frame = await boxOf(chat);
        const pin = chat.locator(".chat__pin");
        const pinBox = await boxOf(pin);
        expect(pinBox.x).toBeGreaterThanOrEqual(frame.x - 0.5);
        expect(pinBox.x + pinBox.width).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
        expect(Math.min(pinBox.width, pinBox.height)).toBeGreaterThanOrEqual(36);
        const title = await boxOf(chat.locator(".chat__head strong"));
        expect(title.width).toBeGreaterThanOrEqual(36);

        await pin.tap();
        await expect(pin).toHaveAttribute("aria-pressed", "true");
        await chat.getByRole("button", { name: language.close }).tap();
        await expect
          .poll(async () => {
            const box = await boxOf(page.locator(".roamer"));
            return box.x < 40 && phone.height - (box.y + box.height) < 48;
          }, { timeout: 20_000 })
          .toBe(true);
      });
    });
  }
}
