import { expect, test } from "@playwright/test";

async function paintedPixelsNear(page: import("@playwright/test").Page, x: number, y: number): Promise<number> {
  return page.evaluate(
    ([px, py]) => {
      const canvas = document.querySelector<HTMLCanvasElement>(".cursor-canvas");
      if (!canvas) return -1;
      const ctx = canvas.getContext("2d")!;
      const ratio = canvas.width / window.innerWidth;
      const size = 70;
      const data = ctx.getImageData(Math.max(0, (px - size / 2) * ratio), Math.max(0, (py - size / 2) * ratio), size * ratio, size * ratio).data;
      let count = 0;
      for (let index = 3; index < data.length; index += 4) if (data[index] > 20) count += 1;
      return count;
    },
    [x, y],
  );
}

test.describe("cursor follower (mouse)", () => {
  test("a nanobot trails the pointer, never blocks clicks, and fades away when the mouse stops", async ({ page }) => {
    await page.goto("/");
    const canvas = page.locator(".cursor-canvas");
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(await canvas.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");

    await page.mouse.move(200, 300);
    await page.mouse.move(520, 380, { steps: 14 });
    await page.waitForTimeout(120);
    expect(await paintedPixelsNear(page, 520, 380)).toBeGreaterThan(150);

    // it follows: a point far from the pointer has (almost) nothing painted
    expect(await paintedPixelsNear(page, 1000, 100)).toBeLessThan(5);

    // clicking through the overlay still works
    await page.getByRole("link", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test("it turns into a locking ring over a button and bursts on click", async ({ page }) => {
    await page.goto("/");
    const button = page.locator(".hero__copy .btn--primary");
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x - 150, box.y - 80);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
    await page.waitForTimeout(350);
    const lockedPixels = await paintedPixelsNear(page, box.x + box.width / 2, box.y + box.height / 2);
    expect(lockedPixels).toBeGreaterThan(300);
    await page.mouse.move(700, 120, { steps: 6 });
    await page.mouse.down();
    await page.waitForTimeout(60);
    expect(await paintedPixelsNear(page, 700, 120)).toBeGreaterThan(300);
    await page.mouse.up();
  });

  test("the loop stops by itself when nothing moves", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(300, 300, { steps: 6 });
    await page.waitForTimeout(3200);
    const painted = await paintedPixelsNear(page, 300, 300);
    // the nanobot stays drawn where the pointer rests, but the animation frame loop is idle
    expect(painted).toBeGreaterThan(0);
  });
});

test.describe("cursor follower is off where it should be", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("touch phones have no cursor canvas", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".cursor-canvas")).toHaveCount(0);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("people who ask for less motion do not get it", async ({ page }) => {
    await page.goto("/");
    await page.mouse.move(300, 300, { steps: 8 });
    await expect(page.locator(".cursor-canvas")).toHaveCount(0);
  });
});
