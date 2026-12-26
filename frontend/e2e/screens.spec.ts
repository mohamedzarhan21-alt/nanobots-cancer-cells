import { expect, test, type Browser, type Page } from "@playwright/test";

import { ACCOUNTS, analyze, PASSWORD } from "./helpers";

// Takes a picture of every page. Runs only when SCREENS points to the output folder.
const OUT = process.env.SCREENS ?? "";
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

type Setup = { lang?: string; theme?: string; role?: keyof typeof ACCOUNTS; phone?: boolean; motion?: boolean };

async function open(browser: Browser, { lang = "en", theme = "dark", role, phone = false, motion = false }: Setup): Promise<Page> {
  const context = await browser.newContext({
    viewport: phone ? PHONE : DESKTOP,
    reducedMotion: motion ? "no-preference" : "reduce",
    locale: "en-US",
  });
  await context.addInitScript(
    ([l, t]) => {
      localStorage.setItem("nb.lang", l);
      localStorage.setItem("nb.theme", t);
    },
    [lang, theme],
  );
  if (role) {
    const response = await context.request.post("/api/auth/login", {
      data: { email: ACCOUNTS[role], password: PASSWORD },
    });
    expect(response.ok()).toBeTruthy();
  }
  return context.newPage();
}

async function shot(page: Page, name: string, fullPage = true): Promise<void> {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  if (fullPage) {
    // scroll through so that sections revealed on scroll are drawn, then return to the top
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 300) {
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(800);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  }
  await page.waitForTimeout(1500);
  await expect(page.locator(".spinner")).toHaveCount(0);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
}

async function visit(page: Page, path: string, name: string): Promise<void> {
  await page.goto(path);
  await shot(page, name);
}

test.skip(!OUT, "set SCREENS to an output folder");
test.setTimeout(600_000);

test("pictures of every page", async ({ browser }) => {
  let page = await open(browser, {});
  await visit(page, "/", "01-home-dark-english");
  await visit(page, "/login", "04-login");
  await visit(page, "/register", "05-register");
  await visit(page, "/no-such-page", "06-page-not-found");
  await visit(await open(browser, { theme: "light" }), "/", "02-home-light-english");
  await visit(await open(browser, { lang: "ar" }), "/", "03-home-arabic");

  page = await open(browser, { role: "user" });
  await visit(page, "/simulation", "07-user-scan-ready");
  const moving = await open(browser, { role: "user", motion: true });
  await moving.goto("/simulation");
  await moving.getByRole("button", { name: "Analyze the scan" }).click();
  await moving.waitForTimeout(900);
  await moving.screenshot({ path: `${OUT}/08-user-scan-running.png` });
  await analyze(page);
  await shot(page, "09-user-scan-result");
  await visit(page, "/results", "10-user-my-results");
  await page.locator(".run h2 a").first().click();
  await expect(page.locator(".result__headline")).toBeVisible();
  await shot(page, "11-user-result-details");
  await visit(page, "/profile", "12-user-profile");
  await page.goto("/");
  await page.getByRole("button", { name: "Ask Nano" }).click();
  await expect(page.getByRole("dialog", { name: /Nano, your site assistant/ })).toBeVisible();
  await page.waitForTimeout(8000);
  await shot(page, "13-user-nano-assistant", false);

  page = await open(browser, { role: "doctor" });
  await visit(page, "/staff/results", "14-doctor-all-results");
  await page.locator('main a[href^="/results/"]').first().click();
  await expect(page.locator(".result__headline")).toBeVisible();
  await shot(page, "15-doctor-result-with-comments");
  await visit(page, "/manage/content", "16-doctor-content-review");
  await page.locator('main table a[href^="/manage/content/"]').first().click();
  await shot(page, "17-doctor-content-editor");

  page = await open(browser, { role: "admin" });
  await visit(page, "/admin/accounts", "18-admin-accounts");
  await visit(page, "/admin/logs", "19-admin-logs");
  await page.getByText("Security log", { exact: true }).click();
  await shot(page, "19b-admin-security-log");
  await visit(page, "/admin/settings", "20-admin-settings");

  await visit(await open(browser, { phone: true }), "/", "21-phone-home");
  page = await open(browser, { phone: true, role: "user" });
  await analyze(page);
  await shot(page, "22-phone-scan-result");
  page = await open(browser, { lang: "ar", theme: "light", role: "user" });
  await page.goto("/simulation");
  await page.getByRole("button", { name: "حلّل الأشعة" }).click();
  await expect(page.getByText("تم الحفظ في نتائجي", { exact: true })).toBeVisible({ timeout: 30_000 });
  await shot(page, "23-arabic-light-scan-result");
});
