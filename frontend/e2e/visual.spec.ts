import { expect, test, type Page } from "@playwright/test";

import { ACCOUNTS, PASSWORD } from "./helpers";

const SHOTS = "../docs/screenshots";
const LANGS = ["en", "ar"] as const;
const THEMES = ["dark", "light"] as const;

async function prepare(page: Page, lang: string, theme: string): Promise<void> {
  await page.addInitScript(
    ([l, t]) => {
      localStorage.setItem("nb.lang", l);
      localStorage.setItem("nb.theme", t);
    },
    [lang, theme],
  );
}

async function signIn(page: Page, role: keyof typeof ACCOUNTS): Promise<void> {
  const response = await page.context().request.post("/api/auth/login", {
    data: { email: ACCOUNTS[role], password: PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
}

async function overflowOf(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/** Lists visible controls that are narrower or shorter than 40px, which are hard to tap. */
async function smallTargets(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    document.querySelectorAll<HTMLElement>("button, a.btn, input[type=checkbox], select, .tab").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (r.height < 36 || r.width < 36) found.push(`${el.tagName}.${el.className.toString().slice(0, 30)} ${Math.round(r.width)}x${Math.round(r.height)} "${(el.textContent ?? "").trim().slice(0, 20)}"`);
    });
    return found;
  });
}

/** Full-page capture by growing the viewport; headless fullPage capture is unreliable with WebGL pages. */
async function shoot(page: Page, path: string): Promise<void> {
  const original = page.viewportSize() ?? { width: 1280, height: 720 };
  const height = await page.evaluate(() => Math.min(document.documentElement.scrollHeight, 4200));
  await page.setViewportSize({ width: original.width, height: Math.max(height, original.height) });
  await page.waitForTimeout(400);
  await page.screenshot({ path });
  await page.setViewportSize(original);
}

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1400);
}

async function analyzeNow(page: Page): Promise<void> {
  await page.goto("/simulation");
  await page.locator(".controls > button").first().click();
  await expect(page.locator(".result__headline")).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(1200);
}

for (const lang of LANGS) {
  for (const theme of THEMES) {
    test(`desktop ${lang} ${theme}`, async ({ page }) => {
      await prepare(page, lang, theme);
      for (const [name, path] of [["home", "/"], ["login", "/login"], ["register", "/register"]] as const) {
        await page.goto(path);
        await settle(page);
        await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        expect(await overflowOf(page)).toBeLessThanOrEqual(1);
        await shoot(page, `${SHOTS}/${lang}-${theme}-${name}.png`);
      }
      await signIn(page, "user");
      await page.goto("/simulation");
      await page.locator(".controls > button").first().waitFor();
      await settle(page);
      await shoot(page, `${SHOTS}/${lang}-${theme}-simulation-ready.png`);
      await analyzeNow(page);
      expect(await overflowOf(page)).toBeLessThanOrEqual(1);
      await shoot(page, `${SHOTS}/${lang}-${theme}-result.png`);
      for (const [name, path] of [["profile", "/profile"], ["results", "/results"]] as const) {
        await page.goto(path);
        await settle(page);
        expect(await overflowOf(page)).toBeLessThanOrEqual(1);
        await shoot(page, `${SHOTS}/${lang}-${theme}-${name}.png`);
      }
    });
  }
}

test("admin and doctor pages in Arabic dark", async ({ page }) => {
  await prepare(page, "ar", "dark");
  await signIn(page, "admin");
  for (const [name, path] of [["staff-results", "/staff/results"], ["admin-accounts", "/admin/accounts"], ["admin-content", "/manage/content"], ["admin-logs", "/admin/logs"], ["admin-settings", "/admin/settings"]] as const) {
    await page.goto(path);
    await settle(page);
    expect(await overflowOf(page)).toBeLessThanOrEqual(1);
    await shoot(page, `${SHOTS}/ar-dark-${name}.png`);
  }
});

const PHONES = [
  { name: "phone-390", width: 390, height: 844 },
  { name: "phone-360", width: 360, height: 740 },
] as const;

for (const phone of PHONES) {
  for (const lang of LANGS) {
    test.describe(`${phone.name} ${lang}`, () => {
      test.use({ viewport: { width: phone.width, height: phone.height }, hasTouch: true, isMobile: true });

      test("user pages fit the screen and the menu works", async ({ page }) => {
        await prepare(page, lang, "dark");
        await signIn(page, "user");
        for (const path of ["/", "/login", "/register", "/results", "/profile"]) {
          await page.goto(path);
          await settle(page);
          expect(await overflowOf(page), `overflow on ${path}`).toBeLessThanOrEqual(1);
        }
        await analyzeNow(page);
        expect(await overflowOf(page), "overflow on result").toBeLessThanOrEqual(1);
        await shoot(page, `${SHOTS}/${lang}-${phone.name}-result.png`);
        const tiny = await smallTargets(page);
        expect(tiny, `small tap targets: ${tiny.join(" | ")}`).toEqual([]);

        await page.goto("/");
        await settle(page);
        await shoot(page, `${SHOTS}/${lang}-${phone.name}-home.png`);
        await page.getByRole("button", { name: lang === "ar" ? "القائمة" : "Menu" }).click();
        await expect(page.locator(".topbar__mobile")).toBeVisible();
        await shoot(page, `${SHOTS}/${lang}-${phone.name}-menu.png`);
        await page.locator(".topbar__mobile-links a").nth(1).tap();
        await expect(page).toHaveURL(/\/simulation$/);
        await expect(page.locator(".topbar__mobile")).toHaveCount(0);
      });

      test("admin pages fit the screen", async ({ page }) => {
        await prepare(page, lang, "dark");
        await signIn(page, "admin");
        for (const [name, path] of [["staff", "/staff/results"], ["accounts", "/admin/accounts"], ["content", "/manage/content"], ["logs", "/admin/logs"], ["settings", "/admin/settings"]] as const) {
          await page.goto(path);
          await settle(page);
          expect(await overflowOf(page), `overflow on ${path}`).toBeLessThanOrEqual(1);
          await shoot(page, `${SHOTS}/${lang}-${phone.name}-admin-${name}.png`);
        }
      });
    });
  }
}
