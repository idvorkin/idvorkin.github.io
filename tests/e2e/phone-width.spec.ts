// ABOUTME: On a phone a page never slides sideways: long links break; wide tables, formulas and players stay in their box.
import { expect, test } from "./base-test";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

for (const [path, wide] of [
  ["/religion", "table"],
  ["/remote-work", "a"],
  ["/ai-art", "iframe"],
  ["/activation", "mjx-container"],
]) {
  test(`${path}: a wide ${wide} fits`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator(`#content-holder ${wide}`).first()).toBeAttached();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}

test("a table too wide for the phone scrolls to its last column", async ({ page }) => {
  await page.goto("/religion");
  const table = page.locator("#content-holder table").first();
  const [shown, whole, moved] = await table.evaluate((el) => {
    el.scrollLeft = 9999;
    return [el.clientWidth, el.scrollWidth, el.scrollLeft];
  });
  expect(whole).toBeGreaterThan(shown);
  expect(moved).toBeGreaterThan(0);
});
