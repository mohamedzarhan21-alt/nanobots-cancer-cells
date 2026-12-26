import { expect, test, type Page } from "@playwright/test";

import { ACCOUNTS, PASSWORD } from "./helpers";

async function open(page: Page, name = "Ask Nano") {
  await page.getByRole("button", { name }).click();
  const dialog = page.getByRole("dialog", { name: /Nano, your site assistant|نانو، مساعد الموقع/ });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function ask(dialog: ReturnType<Page["getByRole"]>, text: string, send = "Send") {
  await dialog.getByRole("textbox").fill(text);
  await dialog.getByRole("button", { name: send }).click();
}

test.describe("assistant (AI path, fake model)", () => {
  test("introduces itself by name and offers questions that fit the page", async ({ page }) => {
    await page.goto("/");
    const dialog = await open(page);
    await expect(dialog.getByText(/I'm Nano, a tiny nanobot/)).toBeVisible();
    await expect(dialog.getByRole("button", { name: "What can I do on this site?" })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.goto("/login");
    const login = await open(page);
    await expect(login.getByRole("button", { name: "I forgot my password" })).toBeVisible();
  });

  test("a visitor gets an AI answer that knows the role and the page, and remembers the conversation", async ({ page }) => {
    await page.goto("/login");
    const dialog = await open(page);
    await ask(dialog, "How do I get in?");
    await expect(dialog.getByText(/FAKE-AI answer \| role: a Visitor \(not signed in\) \| page: the Log in page \| earlier turns: 0/)).toBeVisible({ timeout: 10_000 });
    await expect(dialog.getByText(/hidden plan/)).toHaveCount(0);
    await ask(dialog, "And then?");
    await expect(dialog.getByText(/earlier turns: 2/)).toBeVisible({ timeout: 10_000 });
  });

  test("an Admin on the Accounts page is recognised, and Arabic gets an Arabic answer", async ({ page }) => {
    await page.context().request.post("/api/auth/login", { data: { email: ACCOUNTS.admin, password: PASSWORD } });
    await page.goto("/admin/accounts");
    const dialog = await open(page);
    await ask(dialog, "How do I reset access?");
    await expect(dialog.getByText(/role: signed in as an Admin \| page: the Accounts page/)).toBeVisible({ timeout: 10_000 });
    await ask(dialog, "كيف أحذف حساباً؟");
    await expect(dialog.getByText(/رد تجريبي من الموديل \| الدور: signed in as an Admin/)).toBeVisible({ timeout: 10_000 });
  });

  test("medical questions are answered by the safe built-in reply and never reach the model", async ({ page }) => {
    await page.goto("/");
    const dialog = await open(page);
    await ask(dialog, "What treatment should I take?");
    await expect(dialog.getByText(/cannot give medical advice/)).toBeVisible({ timeout: 10_000 });
    await expect(dialog.getByText(/FAKE-AI/)).toHaveCount(0);
  });

  test("when the model is rate limited the assistant still answers from the built-in help", async ({ page }) => {
    await page.goto("/");
    const dialog = await open(page);
    await ask(dialog, "trigger-limit how do I analyze the scan?");
    await expect(dialog.getByText(/Press 'Analyze the scan'/)).toBeVisible({ timeout: 10_000 });
    // The provider rests for a few seconds after a limit; let it recover so the next tests see the AI again.
    await page.waitForTimeout(5_500);
  });

  test("the ? key opens it, Escape closes it, and a new chat clears the conversation", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("?");
    const dialog = page.getByRole("dialog", { name: /Nano, your site assistant/ });
    await expect(dialog).toBeVisible();
    await ask(dialog, "How do I get in?");
    await expect(dialog.getByText(/FAKE-AI answer/)).toBeVisible({ timeout: 10_000 });
    await dialog.getByRole("button", { name: "New chat" }).click();
    await expect(dialog.getByText(/FAKE-AI answer/)).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("a gentle hint appears when someone stays on a page, only once, and can be dismissed", async ({ page }) => {
    await page.clock.install();
    await page.goto("/");
    await page.clock.fastForward(30_000);
    const hint = page.getByText("Need a hand with this page? Ask Nano");
    await expect(hint).toBeVisible();
    await page.getByRole("button", { name: "Dismiss" }).click();
    await expect(hint).toHaveCount(0);
    await page.clock.fastForward(60_000);
    await expect(hint).toHaveCount(0);
  });

  test("Arabic window: name, direction and answers", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("nb.lang", "ar"));
    await page.goto("/");
    const dialog = await open(page, "اسأل نانو");
    expect(await dialog.evaluate((el) => getComputedStyle(el).direction)).toBe("rtl");
    await expect(dialog.getByText(/أنا نانو، روبوت نانو صغير/)).toBeVisible();
    await ask(dialog, "كيف أبدأ؟", "إرسال");
    await expect(dialog.getByText(/رد تجريبي من الموديل/)).toBeVisible({ timeout: 10_000 });
  });
});
