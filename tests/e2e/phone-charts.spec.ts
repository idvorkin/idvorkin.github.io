// ABOUTME: Drawings that size themselves in script (a graph, charts, boxes of weeks) fit a phone's width.
import { expect, test } from "./base-test";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

for (const [path, drawing] of [
  ["/graph", "#graph canvas"],
  ["/agency", "#chart-ai-era"],
  ["/weeks", ".life-in-weeks .week a"],
]) {
  test(`${path} fits`, async ({ page }) => {
    await page.goto(path);
    const box = page.locator(drawing).first();
    await expect(box).toBeVisible();
    // Drawn, not only present: an empty canvas is 300px wide and fits too.
    await expect.poll(async () => (await box.boundingBox())?.width ?? 0).toBeGreaterThan(20);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}
