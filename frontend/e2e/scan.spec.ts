import { expect, test, type Page } from "@playwright/test";

import { ACCOUNTS, PASSWORD } from "./helpers";

async function setup(page: Page, lang: string, theme: string): Promise<void> {
  await page.addInitScript(
    ([l, t]) => {
      localStorage.setItem("nb.lang", l);
      localStorage.setItem("nb.theme", t);
    },
    [lang, theme],
  );
  const response = await page.context().request.post("/api/auth/login", {
    data: { email: ACCOUNTS.user, password: PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
}

test("lung CT analysis: scan, read the result, and find it saved in My Results (English)", async ({ page }) => {
  await setup(page, "en", "dark");
  await page.goto("/simulation");
  await expect(page.getByText("Press Analyze. The lung scan is ready.")).toBeVisible();
  await page.getByRole("button", { name: "Analyze the scan" }).click();
  await expect(page.getByText("Looking at both lungs.")).toBeVisible();
  await expect(page.locator(".result__headline")).toHaveText("Finding: Lung adenocarcinoma in the left lung.");
  await expect(page.getByText("Saved to My Results", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What do the colors mean?" })).toBeVisible();
  await expect(page.getByText("Suspected tumor area").first()).toBeVisible();
  await expect(page.getByText("Grade 2", { exact: true })).toBeVisible();
  await expect(page.getByText("Stage IIIA", { exact: true })).toBeVisible();
  await expect(page.getByText("Grade colors")).toBeVisible();
  await expect(page.getByText("Stage colors")).toBeVisible();
  await expect(page.getByText(/not medical advice|not a real|not read from|demonstration/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Source and license" })).toHaveAttribute("href", /commons\.wikimedia\.org/);

  await page.goto("/results");
  await expect(page.getByText("Scan: Lung adenocarcinoma").first()).toBeVisible();
  await page.locator(".run h2 a").first().click();
  await expect(page.locator(".result__headline")).toContainText("Lung adenocarcinoma");
});

test("lung CT analysis in Arabic and light theme", async ({ page }) => {
  await setup(page, "ar", "light");
  await page.goto("/simulation");
  await page.getByRole("button", { name: "حلّل الأشعة" }).click();
  await expect(page.locator(".result__headline")).toHaveText("النتيجة: السرطان الغدي (Adenocarcinoma) في الرئة اليسرى.");
  await expect(page.getByText("تم الحفظ في نتائجي", { exact: true })).toBeVisible();
  await expect(page.getByText("الدرجة 2", { exact: true })).toBeVisible();
  await expect(page.getByText("المرحلة IIIA", { exact: true })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("saving does not accept a bad image address", async ({ page }) => {
  await setup(page, "en", "dark");
  await page.goto("/simulation");
  const status = await page.evaluate(async () => {
    const me = (await (await fetch("/api/auth/me")).json()) as { csrf_token: string };
    const response = await fetch("/api/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": me.csrf_token },
      body: JSON.stringify({
        name: "x",
        parameters: { scenario: "lung_ct_sample", seed: 1 },
        result: { kind: "imaging", imaging: { sample_id: "a", image_url: "https://evil.example.com/a.jpg", regions: [] } },
      }),
    });
    return response.status;
  });
  expect(status).toBe(422);
});
