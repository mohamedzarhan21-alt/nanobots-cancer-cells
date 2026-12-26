import { expect, test } from "@playwright/test";

import { ACCOUNTS, analyze, login, PASSWORD } from "./helpers";

test.describe("visitor", () => {
  test("home loads in English and switches to Arabic with RTL", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("See where the cancer is in a lung scan");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await page.getByRole("button", { name: "Switch language" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("اعرف مكان السرطان في أشعة الرئة");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("private addresses send a visitor to login", async ({ page }) => {
    for (const path of ["/admin/accounts", "/admin/logs", "/admin/settings", "/manage/content", "/staff/results", "/results", "/simulation"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }
  });

  test("the removed Learn page and nanobot simulation are gone", async ({ page }) => {
    await page.goto("/learn");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Learn" })).toHaveCount(0);
    const text = (await page.locator("body").innerText()).toLowerCase();
    expect(text).not.toContain("nanobot simulation");
  });

  test("failed login shows one generic message", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(ACCOUNTS.user);
    await page.getByLabel("Password", { exact: true }).fill("wrong-password-1");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    const first = await page.getByRole("alert").textContent();
    await page.getByLabel("Email").fill("nobody@e2e.example.com");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByRole("alert")).toHaveText(first ?? "");
    expect(first).toContain("incorrect");
  });
});

test.describe("user", () => {
  test("user sees no staff menus and is refused on staff pages", async ({ page }) => {
    await login(page, "user");
    await expect(page.getByRole("button", { name: "Admin" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Doctor" })).toHaveCount(0);
    await page.goto("/admin/accounts");
    await expect(page.getByRole("heading", { name: "You do not have access to this page" })).toBeVisible();
    await page.goto("/staff/results");
    await expect(page.getByRole("heading", { name: "You do not have access to this page" })).toBeVisible();
    const denied = await page.evaluate(async () => [(await fetch("/api/admin/users")).status, (await fetch("/api/staff/runs")).status]);
    expect(denied).toEqual([403, 403]);
  });

  test("doctor role request shows pending without doctor access", async ({ page }) => {
    await login(page, "user");
    await page.goto("/profile");
    await page.getByRole("button", { name: "Request Doctor role" }).click();
    await expect(page.getByText("Request pending. You have no Doctor access yet.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Doctor", exact: true })).toHaveCount(0);
  });
});

test.describe("results seen by staff", () => {
  test("doctor and admin see the user's result with the account name, and the doctor can comment", async ({ browser }) => {
    const userPage = await (await browser.newContext()).newPage();
    const doctorPage = await (await browser.newContext()).newPage();
    const adminPage = await (await browser.newContext()).newPage();
    await login(userPage, "user");
    await analyze(userPage);
    await userPage.getByRole("link", { name: "Open saved result" }).click();
    await expect(userPage.locator(".result__headline")).toBeVisible();
    const resultUrl = userPage.url();

    await login(doctorPage, "doctor");
    await doctorPage.goto("/staff/results");
    const row = doctorPage.getByRole("row").filter({ hasText: "user@e2e.example.com" }).first();
    await expect(row).toContainText("Demo User");
    await expect(row).toContainText("Grade 2");
    await expect(row).toContainText("Stage IIIA");
    await doctorPage.goto(resultUrl);
    await expect(doctorPage.getByText("Read-only view of a user's result")).toBeVisible();
    await expect(doctorPage.getByText(/account Demo User \(user@e2e\.example\.com\)/)).toBeVisible();
    await doctorPage.getByLabel("Write a comment").fill("The map is clear and easy to read.");
    await doctorPage.getByRole("button", { name: "Send comment" }).click();
    await expect(doctorPage.getByText("The map is clear and easy to read.")).toBeVisible();

    await login(adminPage, "admin");
    await adminPage.goto("/staff/results");
    await expect(adminPage.getByRole("row").filter({ hasText: "user@e2e.example.com" }).first()).toContainText("Demo User");
    await adminPage.goto(resultUrl);
    await expect(adminPage.getByText(/account Demo User/)).toBeVisible();

    await userPage.reload();
    await expect(userPage.getByText("The map is clear and easy to read.")).toBeVisible();
  });

  test("a user cannot open another user's result", async ({ browser, request }) => {
    const page = await (await browser.newContext()).newPage();
    await login(page, "user");
    await analyze(page);
    const outsider = await (await browser.newContext()).newPage();
    await outsider.goto("/");
    const created = await outsider.evaluate(async (credentials) => {
      const register = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "outsider@e2e.example.com", name: "Outsider", password: credentials, language: "en" }),
      });
      return register.status;
    }, PASSWORD + "-x");
    expect(created).toBe(201);
    const status = await outsider.evaluate(async () => (await fetch("/api/runs/1")).status);
    expect(status).toBe(404);
    void request;
  });
});

test.describe("review workflow", () => {
  test("medical page: doctor approves, admin publishes", async ({ browser }) => {
    const doctorPage = await (await browser.newContext()).newPage();
    const adminPage = await (await browser.newContext()).newPage();

    await login(adminPage, "admin");
    await adminPage.goto("/manage/content");
    await adminPage.getByRole("link", { name: "What are cancer cells?" }).click();
    await expect(adminPage.getByRole("heading", { name: "Edit page" })).toBeVisible();
    await expect(adminPage.locator(".editor__status").getByText("Draft: awaiting Doctor review")).toBeVisible();
    await expect(adminPage.getByRole("button", { name: "Publish" })).toBeDisabled();

    await login(doctorPage, "doctor");
    await doctorPage.goto("/manage/content");
    await doctorPage.getByRole("tab", { name: "Waiting for review" }).click();
    await doctorPage.getByRole("link", { name: "What are cancer cells?" }).click();
    await doctorPage.getByRole("button", { name: "Mark accurate" }).click();
    await expect(doctorPage.locator(".editor__status").getByText("Doctor: accurate")).toBeVisible();
    await expect(doctorPage.getByRole("button", { name: "Publish" })).toHaveCount(0);

    await adminPage.reload();
    await expect(adminPage.getByRole("button", { name: "Publish" })).toBeEnabled();
    await adminPage.getByRole("button", { name: "Publish" }).click();
    await expect(adminPage.getByRole("button", { name: "Unpublish" })).toBeVisible();
  });
});

test.describe("admin", () => {
  test("accounts, logs and settings work", async ({ page }) => {
    await login(page, "admin");
    await page.goto("/admin/accounts");
    await expect(page.getByRole("cell", { name: ACCOUNTS.user })).toBeVisible();
    await page.goto("/admin/logs");
    await expect(page.getByRole("cell", { name: "content.publish" }).first()).toBeVisible();
    await page.getByRole("tab", { name: "Security log" }).click();
    await expect(page.getByRole("cell", { name: "login_failed" }).first()).toBeVisible();
    await page.goto("/admin/settings");
    await expect(page.getByText("Model not connected yet")).toBeVisible();
  });

  test("password is never shown anywhere in the page", async ({ page }) => {
    await login(page, "admin");
    await page.goto("/admin/accounts");
    expect(await page.content()).not.toContain(PASSWORD);
  });
});
