import { expect, test, type Page } from "@playwright/test";

import { login } from "./helpers";

const SAMPLE_URL = "**/samples/lung-adenocarcinoma-ct.json";

/** The same sample, described as a scan with healthy lungs only (test data, to see the "no cancer" path). */
async function useHealthyScan(page: Page) {
  await page.route(SAMPLE_URL, async (route) => {
    const response = await route.fetch();
    const sample = await response.json();
    sample.cancer_type = null;
    sample.grade = null;
    sample.stage = null;
    sample.regions = sample.regions.filter((region: { kind: string }) => region.kind !== "tumor");
    await route.fulfill({ response, json: sample });
  });
}

async function runScan(page: Page) {
  await page.goto("/simulation");
  await page.getByRole("button", { name: "Analyze the scan" }).click();
}

const face = (page: Page) => page.locator(".roamer .nano");

const PARK = "Keep Nano in the corner (it stops walking)";
const RELEASE = "Let Nano walk around again";

/** Opens the chat (Nano may be walking, so the click is sent straight to the button), flips the pin, closes the chat. */
async function flipPin(page: Page, expectedLabel: string) {
  await page.locator(".roamer .chat-fab").evaluate((button) => (button as HTMLElement).click());
  const chat = page.getByRole("dialog", { name: /Nano, your site assistant/ });
  await expect(chat).toBeVisible();
  await chat.getByRole("button", { name: expectedLabel }).click();
  await page.keyboard.press("Escape");
  await expect(chat).toHaveCount(0);
}

test.describe("keeping Nano in the corner", () => {
  test("the pin in the chat header parks Nano: it stops walking but keeps doing tricks, and the choice is remembered", async ({ page }) => {
    await page.goto("/");
    const roamer = page.locator(".roamer");
    // Let it wander away first, so the way back is real.
    await expect
      .poll(async () => (await roamer.boundingBox())!.x, { timeout: 60_000 })
      .toBeGreaterThan(120);

    await flipPin(page, PARK);
    const view = page.viewportSize()!;
    await expect
      .poll(async () => {
        const box = (await roamer.boundingBox())!;
        return box.x < 40 && view.height - (box.y + box.height) < 40;
      }, { timeout: 15_000 })
      .toBe(true);

    // Parked means it never walks away, but it still performs its little tricks.
    const parkedAt = await roamer.boundingBox();
    const seen = new Set<string>();
    await expect
      .poll(async () => {
        expect(await roamer.boundingBox()).toEqual(parkedAt);
        await expect(face(page)).not.toHaveAttribute("data-walk", /.+/);
        const trick = await face(page).getAttribute("data-trick");
        if (trick) seen.add(trick);
        return seen.size;
      }, { timeout: 45_000, intervals: [200] })
      .toBeGreaterThanOrEqual(2);

    // After a reload it is still parked, and the pin says so.
    await page.reload();
    await page.locator(".roamer .chat-fab").evaluate((button) => (button as HTMLElement).click());
    const chat = page.getByRole("dialog", { name: /Nano, your site assistant/ });
    await expect(chat.getByRole("button", { name: RELEASE })).toHaveAttribute("aria-pressed", "true");
    await chat.getByRole("button", { name: RELEASE }).click();
    await page.keyboard.press("Escape");

    // Released: it walks around again.
    const home = await roamer.boundingBox();
    await expect
      .poll(async () => {
        const box = (await roamer.boundingBox())!;
        return Math.hypot(box.x - home!.x, box.y - home!.y);
      }, { timeout: 60_000 })
      .toBeGreaterThan(60);
  });

  test("the pin is not a loose button on the page, it sits beside the other chat buttons", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".roamer__pin")).toHaveCount(0);
    await page.locator(".roamer .chat-fab").evaluate((button) => (button as HTMLElement).click());
    const chat = page.getByRole("dialog", { name: /Nano, your site assistant/ });
    const pin = await chat.getByRole("button", { name: PARK }).boundingBox();
    const bell = await chat.getByRole("button", { name: /Sounds on/ }).boundingBox();
    expect(Math.abs(pin!.y - bell!.y)).toBeLessThan(4);
    expect(Math.abs(pin!.x - bell!.x)).toBeLessThan(80);
  });

  test("the chat still opens from a parked Nano", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("nb.nano.parked", "on"));
    await page.goto("/");
    await page.getByRole("button", { name: "Ask Nano" }).click();
    await expect(page.getByRole("dialog", { name: /Nano, your site assistant/ })).toBeVisible();
  });
});

test.describe("Nano reacts to the scan", () => {
  // The installed-app cache would answer the sample request before the test can swap it.
  test.use({ serviceWorkers: "block" });

  test("it cries and says it is sad when a tumor is marked", async ({ page }) => {
    await login(page, "user");
    await runScan(page);
    await expect(page.locator(".result__headline")).toBeVisible({ timeout: 20_000 });
    await expect(face(page)).toHaveAttribute("data-mood", "crying");
    await expect(page.locator(".nano-says")).toContainText("I can see a tumor marked in this scan");
    await expect(page.locator(".nano-says")).toContainText("Only a doctor can tell what it means");
    // After a while it calms down again.
    await expect(face(page)).not.toHaveAttribute("data-mood", "crying", { timeout: 15_000 });
    await expect(page.locator(".nano-says")).toHaveCount(0);
  });

  test("it is overjoyed when no tumor is marked", async ({ page }) => {
    await useHealthyScan(page);
    await login(page, "user");
    await runScan(page);
    await expect(page.locator(".result__headline, .sim__result").first()).toBeVisible({ timeout: 20_000 });
    await expect(face(page)).toHaveAttribute("data-mood", "joyful");
    await expect(page.locator(".nano-says")).toContainText("I cannot see any tumor marked in this scan");
    await expect(face(page)).not.toHaveAttribute("data-mood", "joyful", { timeout: 15_000 });
  });

  test("the open chat shows the same feeling in its header", async ({ page }) => {
    await login(page, "user");
    await page.goto("/simulation");
    await page.getByRole("button", { name: "Ask Nano" }).click();
    const chat = page.getByRole("dialog", { name: /Nano, your site assistant/ });
    await expect(chat).toBeVisible();
    await page.getByRole("button", { name: "Analyze the scan", exact: true }).dispatchEvent("click");
    await expect(chat.locator("header .nano")).toHaveAttribute("data-mood", "crying", { timeout: 20_000 });
    await expect(chat.locator(".chat__status")).toHaveText("Feeling sad...");
  });

  test("a parked Nano reacts in its corner without moving", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("nb.nano.parked", "on"));
    await login(page, "user");
    await page.goto("/simulation");
    const before = await page.locator(".roamer").boundingBox();
    await page.getByRole("button", { name: "Analyze the scan" }).click();
    await expect(face(page)).toHaveAttribute("data-mood", "crying", { timeout: 20_000 });
    expect(await page.locator(".roamer").boundingBox()).toEqual(before);
  });
});
