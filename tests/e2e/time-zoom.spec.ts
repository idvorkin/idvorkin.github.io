// ABOUTME: Checks the "larger time frame" slider on /anxiety in a real browser.
// ABOUTME: Covers keyboard and pointer, layout stability at phone width, print, and the page without JavaScript.

import { type Page, expect, test } from "./base-test";

async function spikeHeight(page: Page): Promise<number> {
  return page.locator(".tz-live .tz-spike").evaluate((path) => path.getBoundingClientRect().height);
}

test.describe("Anxiety time zoom", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("arrow keys shrink the spike", async ({ page }) => {
    await page.goto("/anxiety");
    const slider = page.getByRole("slider", { name: "How does this look in a larger time frame?" });
    await expect(slider).toHaveAttribute("aria-valuetext", /^an hour/);
    const tall = await spikeHeight(page);

    await slider.focus();
    for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
    await expect(page.locator(".tz-window")).toHaveText("a week");
    await expect.poll(() => spikeHeight(page)).toBeLessThan(tall / 2);
  });

  test("a drag shrinks the spike", async ({ page }) => {
    // Reduced motion also turns off the site's smooth scrolling, which would carry the slider out from under the mouse.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/anxiety");
    const slider = page.locator(".tz input");
    const tall = await spikeHeight(page);

    await slider.hover();
    await page.mouse.down();
    const box = await slider.boundingBox();
    if (!box) throw new Error("slider has no box");
    await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(page.locator(".tz-window")).toHaveText("20 years");
    expect(await spikeHeight(page)).toBeLessThan(tall / 4);
  });

  test("the live view takes exactly the still's room and fits the phone", async ({ page }) => {
    await page.goto("/anxiety");
    await expect(page.locator(".tz-live")).toBeVisible();
    const [still, live] = await page.evaluate(() =>
      [".tz-still", ".tz-live"].map((s) => document.querySelector(s)?.getBoundingClientRect().toJSON()),
    );
    expect(live).toEqual(still);
    expect(await page.locator(".tz").evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  });

  test("print shows the three windows instead of the slider", async ({ page }) => {
    await page.goto("/anxiety");
    await expect(page.locator(".tz-live")).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".tz-live")).toBeHidden();
    await expect(page.locator(".tz-still")).toHaveCSS("opacity", "1");
  });
});

test.describe("Anxiety time zoom without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the still stands in for the slider", async ({ page }) => {
    await page.goto("/anxiety");
    await expect(page.locator(".tz-still")).toHaveCSS("opacity", "1");
    await expect(page.locator(".tz-still text")).toHaveText([/an hour/, /a week/, /20 years/]);
    await expect(page.locator(".tz input")).toHaveCount(0);
  });
});
