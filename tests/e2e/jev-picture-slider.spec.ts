// ABOUTME: Checks the slider under the picture on /jev in a real browser.
// ABOUTME: Covers touch, mouse, keyboard, a phone's width, a steady layout, and no JavaScript.
// Intent: the author asked for "a slider to pick between pictures", with the felt characters first.
import { expect, test } from "./base-test";

test.describe("the picture slider on /jev", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("works by touch, mouse and keyboard, and the text below stays put", async ({ page }) => {
    await page.goto("/jev#how-do-you-combine-it");
    const block = page.locator("[data-picture-slider]");
    const felt = block.locator('[data-picture="Felt characters"]');
    const drawing = block.locator('[data-picture="Drawing"]');
    const slider = block.getByRole("slider", { name: "Picture" });
    await expect(felt).toBeVisible();
    await expect(drawing).toBeHidden();
    await slider.scrollIntoViewIfNeeded();
    const height = (await block.boundingBox())?.height;
    const box = (await slider.boundingBox()) as { x: number; y: number; width: number; height: number };
    const middle = box.height / 2;

    await slider.tap({ position: { x: box.width - 6, y: middle } });
    await expect(drawing).toBeVisible();
    await expect(felt).toBeHidden();
    expect((await block.boundingBox())?.height).toBe(height);

    await slider.click({ position: { x: 6, y: middle } });
    await expect(felt).toBeVisible();

    await slider.press("ArrowRight");
    await expect(drawing).toBeVisible();
    await slider.press("ArrowLeft");
    await expect(felt).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("shows the felt characters and no dead slider", async ({ page }) => {
      await page.goto("/jev");
      const block = page.locator("[data-picture-slider]");
      await expect(block.locator('[data-picture="Felt characters"]')).toBeVisible();
      for (const picture of await block.locator("img").all()) {
        await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
      }
      await expect(block.locator('[data-picture="Drawing"]')).toBeHidden();
      await expect(block.locator("input")).toBeHidden();
    });
  });
});
