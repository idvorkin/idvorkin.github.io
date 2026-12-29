// ABOUTME: The orchestrator widget in its post: the viewer in its box, the table's check boxes, and every width it is read at.
// ABOUTME: One visit that starts on a phone and ends in a narrow column of a wide window.
import { type Page, expect, test } from "./base-test";

/** What sticks out of its box in the drawing, at any of the slider's 11 places: words of their block, the rest of the drawing. */
const sticksOut = (page: Page) =>
  page.locator("#orc-stack-view").evaluate((viewer) => {
    const slider = viewer.querySelector(".orcv-range") as HTMLInputElement;
    const drawing = viewer.querySelector(".orc-svg") as Element;
    const out = (el: Element, box: Element) => {
      const [a, b] = [el.getBoundingClientRect(), box.getBoundingClientRect()];
      return a.left < b.left - 1 || a.right > b.right + 1 || a.top < b.top - 1 || a.bottom > b.bottom + 1;
    };
    const found: string[] = [];
    let words = 0;
    for (let place = 0; place <= 10; place++) {
      slider.value = String(place);
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      for (const drop of drawing.getAnimations({ subtree: true })) drop.finish();
      for (const el of drawing.querySelectorAll("rect, text")) {
        if (!el.getBoundingClientRect().width) continue;
        const block = el.matches("text") ? el.closest(".orc-brick")?.querySelector("rect") : null;
        if (block) words++;
        if (out(el, block ?? drawing)) found.push(`place ${place}: ${el.textContent?.trim() || "a block"}`);
      }
    }
    if (out(drawing, viewer.querySelector(".orcv-canvas") as Element)) found.push("the drawing");
    return { found, words };
  });

test("the post's orchestrator fits every width, and its table answers its check boxes", async ({ page }) => {
  test.setTimeout(90_000);
  await page.route(/^https:\/\/(?!cdn\.jsdelivr\.net\/npm\/bootstrap|code\.jquery)/, (route) => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ai-orchestrator", { waitUntil: "domcontentloaded" });

  const box = page.locator("#orc-stack");
  const drawing = box.locator(".orc-svg");
  const slider = box.getByRole("slider");
  const next = box.getByRole("button", { name: "Next" });
  const title = box.locator(".orcv-t");
  const count = box.locator(".orcv-count");
  const shown = (part: string) => box.locator(`${part}:visible`);

  await test.step("the viewer comes first, its controls on top and no title line, and opens on the whole stack", async () => {
    await expect(box.locator("> :nth-child(1)")).toHaveId("orc-stack-view");
    await expect(box.locator(".orcv-fig > :nth-child(1)")).toHaveClass("orcv-bar");
    await expect(box.locator(".orc-title, .orc-sub")).toHaveCount(0);
    await expect(title).toHaveText("The whole stack");
    await expect(box.locator(".orc-brick:not([hidden])")).toHaveCount(19);
  });

  await test.step("the Execution check box hides its three rows and dims its blocks, and brings both back", async () => {
    const layer = box.getByRole("checkbox", { name: "Execution" });
    const worker = box.locator(".orc-exec").first();
    await layer.uncheck();
    await expect(shown('tr[data-layer="exec"]')).toHaveCount(0);
    await expect(shown("tbody tr")).toHaveCount(7);
    await expect(drawing).toHaveClass(/\boff-exec\b/);
    await expect(worker).toHaveCSS("opacity", "0.12");
    await expect(box.locator(".orc-land").first()).toHaveCSS("opacity", "1");
    await layer.check();
    await expect(shown('tr[data-layer="exec"]')).toHaveCount(3);
    await expect(drawing).not.toHaveClass(/off-exec/);
    await expect(worker).toHaveCSS("opacity", "1");
  });

  await test.step("the firstmate check box hides that column, its heading and all ten cells, and no other", async () => {
    const column = box.getByRole("checkbox", { name: "firstmate" });
    await column.uncheck();
    await expect(shown('#orc-parts [data-col="1"]')).toHaveCount(0);
    await expect(shown("#orc-parts [data-col]")).toHaveCount(33);
    await column.check();
    await expect(shown('#orc-parts [data-col="1"]')).toHaveCount(11);
  });

  await test.step("the last check box hides why each block exists", async () => {
    await expect(shown(".orc-why")).toHaveCount(10);
    await box.getByRole("checkbox", { name: "why the block exists" }).uncheck();
    await expect(shown(".orc-why")).toHaveCount(0);
  });

  await test.step("Next walks to the first block, then to words in bold where the data marks them", async () => {
    await next.click();
    await expect(count).toHaveText("block 0 of 9");
    await next.click();
    const solution = box.locator('[data-orc="solution"]');
    await expect(solution).toHaveText(
      "A work ledger outside the agent. A fresh session picks up where the dead one stopped.",
    );
    await expect(solution.locator("b")).toHaveText("work ledger");
    await expect(solution.locator("b")).toHaveCSS("font-weight", "700");
  });

  // The bug: the drop-in animation held every block that had arrived at full strength, over both dimming rules.
  await test.step("further on, blocks already seen are fainter than the new ones, and the check box still dims its own", async () => {
    for (let press = 0; press < 4; press++) await next.click();
    await expect(count).toHaveText("block 5 of 9");
    const layer = box.getByRole("checkbox", { name: "Execution" });
    const worker = box.locator(".orc-exec").first();
    const ledger = box.locator('.orc-brick[data-from="1"]');
    const dispatcher = box.locator('.orc-brick[data-from="5"]').first();
    await expect(dispatcher).toHaveCSS("opacity", "1");
    await expect(ledger).toHaveCSS("opacity", "0.55");
    await expect(worker).toHaveCSS("opacity", "0.55");
    await layer.uncheck();
    await expect(worker).toHaveCSS("opacity", "0.12");
    await expect(ledger).toHaveCSS("opacity", "0.55");
    await layer.check();
    await expect(worker).toHaveCSS("opacity", "0.55");
  });

  await test.step("on a phone the slider works, the drawing fits, and the table scrolls in its own box", async () => {
    await slider.click();
    await expect(title).toHaveText("4. You cannot see them");
    const canvas = await box.locator(".orcv-canvas").evaluate((el) => [el.scrollWidth, el.clientWidth]);
    expect(canvas[0]).toBe(canvas[1]);
    const lastColumn = box.getByRole("columnheader", { name: "Mine" });
    await box.getByRole("columnheader", { name: "Block" }).scrollIntoViewIfNeeded();
    await expect(lastColumn).not.toBeInViewport();
    await lastColumn.scrollIntoViewIfNeeded();
    await expect(lastColumn).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => [document.documentElement.scrollWidth, window.scrollX])).toEqual([390, 0]);
  });

  for (const [width, height, phone] of [
    [390, 844, true],
    [320, 844, true],
    [430, 932, true],
    [844, 390, false],
    [1280, 800, false],
  ] as const) {
    await test.step(`at ${width} px nothing sticks out of the drawing, ${phone ? "with" : "without"} the hint to turn the phone`, async () => {
      await page.setViewportSize({ width, height });
      await expect(box.locator(".orc-svg[data-compact]")).toHaveCount(phone ? 1 : 0);
      const { found, words } = await sticksOut(page);
      expect(found).toEqual([]);
      expect(words).toBeGreaterThan(100);
      await expect(box.getByText("For a wider view, try landscape or desktop.")).toBeVisible({ visible: phone });
    });
  }

  await test.step("a narrower column alone makes the drawing compact at the same block, and wide again after", async () => {
    await slider.press("Home");
    for (let press = 0; press < 4; press++) await slider.press("ArrowRight");
    await expect(count).toHaveText("block 3 of 9");
    // The second worker, its worktree and the slot they stand in.
    await expect(shown(".orc-mobile-hide")).toHaveCount(3);
    const viewer = page.locator("#orc-stack-view");
    await viewer.evaluate((el) => el.style.setProperty("width", "300px"));
    await expect(drawing).toHaveAttribute("data-compact");
    await expect(shown(".orc-mobile-hide")).toHaveCount(0);
    await expect(count).toHaveText("block 3 of 9");
    await viewer.evaluate((el) => el.style.removeProperty("width"));
    await expect(drawing).not.toHaveAttribute("data-compact");
    await expect(shown(".orc-mobile-hide")).toHaveCount(3);
    await expect(count).toHaveText("block 3 of 9");
  });
});
