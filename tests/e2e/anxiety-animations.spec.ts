// ABOUTME: Checks the two animations on /anxiety in a real browser.
// ABOUTME: Covers playing on scroll, touch, labels that never collide, a steady layout, reduced motion, and no JavaScript.

import { expect, test } from "./base-test";

for (const name of ["gap", "view"]) {
  test.describe(`Anxiety ${name} animation`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

    test("waits for the reader, plays, and a tap pauses it", async ({ page }) => {
      await page.goto("/anxiety");
      const figure = page.locator(`[data-anxiety="${name}"]`);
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
      const figure = page.locator(`[data-anxiety="${name}"]`);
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
      const figure = page.locator(`[data-anxiety="${name}"]`);
      await figure.scrollIntoViewIfNeeded();
      await expect(figure.locator("input")).toHaveValue("100");
      await expect(figure.locator("button")).toBeHidden();
    });
  });
}

test.describe("Anxiety animations without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the last frames stand in", async ({ page }) => {
    await page.goto("/anxiety");
    await expect(page.locator('[data-anxiety="gap"] svg')).toContainText("Gap closes");
    await expect(page.locator('[data-anxiety="view"] > svg')).toContainText("10 years ago");
    await expect(page.locator(".anx-control").first()).toBeHidden();
  });
});
