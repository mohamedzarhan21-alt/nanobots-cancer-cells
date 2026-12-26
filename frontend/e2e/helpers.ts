import { expect, type Page } from "@playwright/test";

export const PASSWORD = process.env.E2E_PASSWORD ?? "";
export const ACCOUNTS = {
  admin: "admin@e2e.example.com",
  doctor: "doctor@e2e.example.com",
  user: "user@e2e.example.com",
} as const;

export async function login(page: Page, role: keyof typeof ACCOUNTS): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(ACCOUNTS[role]);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByRole("button", { name: /Demo/ })).toBeVisible();
}

/** Opens the Simulation page, presses Analyze and waits until the result is shown and saved. */
export async function analyze(page: Page): Promise<void> {
  await page.goto("/simulation");
  await page.getByRole("button", { name: "Analyze the scan" }).click();
  await expect(page.locator(".result__headline")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Saved to My Results", { exact: true })).toBeVisible({ timeout: 20_000 });
}
