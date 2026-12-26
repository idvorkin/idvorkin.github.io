// ABOUTME: Checks the still and the animation on /anxiety in a real browser.
// ABOUTME: Covers playing on scroll, touch, labels that never collide, a steady layout, reduced motion, and no JavaScript.

import { expect, test } from "./base-test";

test.describe("Anxiety animation", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("waits for the reader, plays, and a tap pauses it", async ({ page }) => {
    await page.goto("/anxiety");
    const figure = page.locator("[data-anxiety]");
    await expect(figure).toHaveClass(/is-live/);
    await expect(figure.locator("input")).toHaveValue("0");
    await figure.locator("svg").first().scrollIntoViewIfNeeded();
    await expect.poll(async () => Number(await figure.locator("input").inputValue())).toBeGreaterThan(3);
    await figure.getByRole("button", { name: "Pause" }).tap();
    const stopped = await figure.locator("input").inputValue();
    await page.waitForTimeout(400);
    await expect(figure.locator("input")).toHaveValue(stopped);
    await expect(figure.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  });

  test("no label touches another at any moment, and the figure never changes size", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/anxiety");
    const figure = page.locator("[data-anxiety]");
    await expect(figure).toHaveClass(/is-live/);
    const problems = await figure.evaluate((el) => {
      const slider = el.querySelector("input") as HTMLInputElement;
      const height = el.getBoundingClientRect().height;
      const found: string[] = [];
      for (let at = 0; at <= 100; at++) {
        slider.value = String(at);
        slider.dispatchEvent(new Event("input"));
        if (Math.abs(el.getBoundingClientRect().height - height) > 0.5) found.push(`${at}: size`);
        if (el.scrollWidth > el.clientWidth) found.push(`${at}: too wide`);
        const inside = el.getBoundingClientRect();
        const labels = [...el.querySelectorAll("svg text")].filter((t) => t.getAttribute("opacity") !== "0.00");
        labels.forEach((a, i) => {
          const p = a.getBoundingClientRect();
          if (p.left < inside.left || p.right > inside.right) found.push(`${at}: ${a.textContent} outside`);
          for (const b of labels.slice(i + 1)) {
            const q = b.getBoundingClientRect();
            // Two units of a text box are the space above its capitals.
            if (p.left < q.right && q.left < p.right && p.top + 2 < q.bottom && q.top + 2 < p.bottom)
              found.push(`${at}: ${a.textContent} on ${b.textContent}`);
          }
        });
      }
      return found;
    });
    expect(problems).toEqual([]);
  });

  test("reduced motion shows the last frame and leaves the slider", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/anxiety");
    const figure = page.locator("[data-anxiety]");
    await figure.scrollIntoViewIfNeeded();
    await expect(figure.locator("input")).toHaveValue("100");
    await expect(figure.locator("button")).toBeHidden();
  });
});

for (const width of [390, 1080]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`Anxiety pictures fit at ${width} px, ${colorScheme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/anxiety");
      await expect(page.locator("[data-anxiety]")).toHaveClass(/is-live/);
      const sizes = await page
        .locator("[data-still] text")
        .evaluateAll((all) => all.map((t) => t.getBoundingClientRect().height));
      expect(Math.min(...sizes)).toBeGreaterThan(12);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(
        0,
      );
      expect(errors).toEqual([]);
    });
  }
}

test.describe("Anxiety pictures without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the still and the last frame stand in", async ({ page }) => {
    await page.goto("/anxiety");
    await expect(page.locator("[data-still] > svg")).toContainText("How it is, zoomed out");
    await expect(page.locator("[data-anxiety] > svg")).toContainText("20 years");
    await expect(page.locator(".anx-control")).toBeHidden();
  });
});
