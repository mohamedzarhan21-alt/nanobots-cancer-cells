import { expect, test, type Page } from "@playwright/test";

/** Replaces the browser's audio and speech features with recorders so the tests can see what Nano tried to do. */
async function stubMedia(page: Page, options: { recognition: boolean }) {
  await page.addInitScript((withRecognition) => {
    const log = { tones: 0, spoken: [] as string[], cancelled: 0, listened: 0 };
    (window as unknown as { __nano: typeof log }).__nano = log;

    class FakeParam {
      setValueAtTime() {}
      exponentialRampToValueAtTime() {}
    }
    class FakeNode {
      frequency = new FakeParam();
      gain = new FakeParam();
      type = "sine";
      connect(next: unknown) {
        return next;
      }
      start() {
        log.tones += 1;
      }
      stop() {}
    }
    class FakeAudioContext {
      currentTime = 0;
      state = "running";
      destination = {};
      resume() {
        return Promise.resolve();
      }
      createOscillator() {
        return new FakeNode();
      }
      createGain() {
        return new FakeNode();
      }
    }
    (window as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;

    class FakeUtterance {
      text: string;
      lang = "";
      voice: unknown = null;
      rate = 1;
      pitch = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: FakeUtterance, configurable: true });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [],
        cancel: () => {
          log.cancelled += 1;
        },
        speak: (utterance: FakeUtterance) => {
          log.spoken.push(utterance.text);
          utterance.onstart?.();
          setTimeout(() => utterance.onend?.(), 400);
        },
      },
    });

    if (!withRecognition) {
      // Chromium ships its own recognizer; hide it so the page sees a browser that cannot listen.
      Object.defineProperty(window, "SpeechRecognition", { value: undefined, configurable: true });
      Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined, configurable: true });
    }
    if (withRecognition) {
      class FakeRecognition {
        lang = "";
        interimResults = false;
        continuous = false;
        onresult: ((event: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        onerror: ((event: { error: string }) => void) | null = null;
        start() {
          log.listened += 1;
          setTimeout(() => {
            this.onresult?.({ results: [{ isFinal: true, 0: { transcript: "How do I get in?" } }] });
            this.onend?.();
          }, 250);
        }
        stop() {
          this.onend?.();
        }
      }
      Object.defineProperty(window, "SpeechRecognition", { value: FakeRecognition, configurable: true });
      Object.defineProperty(window, "webkitSpeechRecognition", { value: FakeRecognition, configurable: true });
    }
  }, options.recognition);
}

async function openNano(page: Page) {
  await page.getByRole("button", { name: "Ask Nano" }).click();
  const dialog = page.getByRole("dialog", { name: /Nano, your site assistant/ });
  await expect(dialog).toBeVisible();
  return dialog;
}

const stats = (page: Page) =>
  page.evaluate(() => (window as unknown as { __nano: { tones: number; spoken: string[]; cancelled: number; listened: number } }).__nano);

test.describe("Nano's face and sounds", () => {
  test("shows a face that changes while it thinks and answers, and plays sounds", async ({ page }) => {
    await stubMedia(page, { recognition: false });
    await page.goto("/login");
    const dialog = await openNano(page);
    const face = dialog.locator("header .nano");
    await expect(face).toHaveAttribute("data-mood", "idle");
    await expect(dialog.locator(".chat__status")).toHaveText("Online and curious");

    await dialog.getByRole("textbox").fill("How do I get in?");
    await dialog.getByRole("button", { name: "Send" }).click();
    await expect(dialog.getByText(/FAKE-AI answer/)).toBeVisible({ timeout: 10_000 });
    await expect(face).toHaveAttribute("data-mood", "happy");
    expect((await stats(page)).tones).toBeGreaterThan(3);
  });

  test("an answer types out once and never restarts", async ({ page }) => {
    await stubMedia(page, { recognition: false });
    await page.goto("/login");
    const dialog = await openNano(page);
    await dialog.getByRole("textbox").fill("How do I get in?");
    await dialog.getByRole("button", { name: "Send" }).click();
    const reply = dialog.locator(".chat__bubble--bot").nth(1);
    await expect(reply).toContainText("FAKE-AI", { timeout: 10_000 });
    const lengths = await page.evaluate(async () => {
      const el = document.querySelectorAll(".chat__bubble--bot")[1];
      const seen: number[] = [];
      for (let i = 0; i < 25; i += 1) {
        seen.push(el.textContent?.length ?? 0);
        await new Promise((resolve) => setTimeout(resolve, 60));
      }
      return seen;
    });
    for (let i = 1; i < lengths.length; i += 1) expect(lengths[i]).toBeGreaterThanOrEqual(lengths[i - 1]);
  });

  test("Nano wanders around the page, stays inside the window and still opens the chat", async ({ page }) => {
    await stubMedia(page, { recognition: false });
    await page.goto("/");
    const roamer = page.locator(".roamer");
    const start = await roamer.boundingBox();
    expect(start).not.toBeNull();
    await expect
      .poll(async () => {
        const box = await roamer.boundingBox();
        return box ? Math.hypot(box.x - start!.x, box.y - start!.y) : 0;
      }, { timeout: 45_000 })
      .toBeGreaterThan(60);
    const view = page.viewportSize()!;
    for (let step = 0; step < 6; step += 1) {
      const box = (await roamer.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(view.width);
      expect(box.y + box.height).toBeLessThanOrEqual(view.height);
      await page.waitForTimeout(700);
    }
    await openNano(page);
  });

  test("it does something new with its body and eyes now and then", async ({ page }) => {
    await stubMedia(page, { recognition: false });
    await page.goto("/");
    const seen = new Set<string>();
    await expect
      .poll(async () => {
        const trick = await page.locator(".roamer .nano").getAttribute("data-trick");
        if (trick) seen.add(trick);
        return seen.size;
      }, { timeout: 45_000, intervals: [150] })
      .toBeGreaterThanOrEqual(2);
  });

  test("Nano stays still when the person prefers reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await stubMedia(page, { recognition: false });
    await page.goto("/");
    const before = await page.locator(".roamer").boundingBox();
    await page.waitForTimeout(6_000);
    expect(await page.locator(".roamer").boundingBox()).toEqual(before);
    await expect(page.locator(".roamer .nano")).not.toHaveAttribute("data-trick", /.+/);
  });

  test("the bell turns sounds off for good and the choice is remembered", async ({ page }) => {
    await stubMedia(page, { recognition: false });
    await page.goto("/login");
    let dialog = await openNano(page);
    await dialog.getByRole("button", { name: /Sounds on/ }).click();
    await expect(dialog.getByRole("button", { name: /Sounds off/ })).toHaveAttribute("aria-pressed", "false");
    const before = (await stats(page)).tones;
    await dialog.getByRole("textbox").fill("Hello");
    await dialog.getByRole("button", { name: "Send" }).click();
    await expect(dialog.locator(".chat__bubble--bot").nth(1)).toBeVisible({ timeout: 10_000 });
    expect((await stats(page)).tones).toBe(before);

    await page.reload();
    dialog = await openNano(page);
    await expect(dialog.getByRole("button", { name: /Sounds off/ })).toBeVisible();
  });

  test("the microphone takes a spoken question and sends it", async ({ page }) => {
    await stubMedia(page, { recognition: true });
    await page.goto("/");
    const dialog = await openNano(page);
    await dialog.getByRole("button", { name: "Speak your question" }).click();
    await expect(dialog.getByText("How do I get in?", { exact: true }).first()).toBeVisible({ timeout: 5_000 });
    await expect(dialog.getByText(/FAKE-AI answer/)).toBeVisible({ timeout: 10_000 });
    expect((await stats(page)).listened).toBe(1);
  });

  test("the microphone button is hidden when the browser cannot listen", async ({ page }) => {
    await stubMedia(page, { recognition: false });
    await page.goto("/");
    const dialog = await openNano(page);
    await expect(dialog.getByRole("button", { name: "Speak your question" })).toHaveCount(0);
  });

  test("works in Arabic with the same controls", async ({ page }) => {
    await stubMedia(page, { recognition: true });
    await page.addInitScript(() => localStorage.setItem("nb.lang", "ar"));
    await page.goto("/");
    await page.getByRole("button", { name: "اسأل نانو" }).click();
    const dialog = page.getByRole("dialog", { name: /نانو، مساعد الموقع/ });
    await expect(dialog.getByRole("button", { name: "قل سؤالك بصوتك" })).toBeVisible();
    await expect(dialog.locator(".chat__status")).toHaveText("متصل وفضولي");
  });
});
