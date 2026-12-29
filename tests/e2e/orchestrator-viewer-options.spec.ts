// ABOUTME: The orchestrator viewer, twice on its test page: controls above the words, or between words and drawing.
// ABOUTME: Walks the story by button, keyboard, slider and Play, at phone and desktop width, with and without motion.
import { type Page, expect, test } from "./base-test";

/** The slider's 11 places: the mark's words, and how many blocks are drawn there. */
const STORY: [mark: string, shown: number][] = [
  ["The whole stack", 19],
  ["One agent in a terminal", 2],
  ["It forgets", 3],
  ["It is serial", 6],
  ["Workers collide", 9],
  ["You cannot see them", 12],
  ["Which agent? Who has quota?", 14],
  ["Nobody is watching", 15],
  ["Done is a lie", 17],
  ["Chat is the wrong shape for review", 18],
  ["No one view of the whole", 19],
];
const PLACES = STORY.map(([mark, shown], n) => ({
  title: n ? `${n - 1}. ${mark}` : mark,
  shown,
  count: n ? `block ${n - 1} of 9` : "the whole stack",
  slider: n,
  back: n > 0,
  next: true,
}));
const VIEWERS = ["#orc-top", "#orc-between"];

/** Makes each move in turn (a place for the slider, a press on Next, or none) and says what the viewer then shows. */
const walk = (page: Page, viewer: string, moves: (number | "next" | "look")[]) =>
  page.locator(viewer).evaluate((root, moves) => {
    const part = (name: string) => root.querySelector(`[data-orc="${name}"]`) as HTMLButtonElement & HTMLInputElement;
    const barAt: number[] = [];
    let pageWidth = 0;
    const places = moves.map((move) => {
      if (move === "next") part("next").click();
      if (typeof move === "number") {
        part("range").value = String(move);
        part("range").dispatchEvent(new Event("input", { bubbles: true }));
      }
      const bar = root.querySelector(".orcv-bar") as HTMLElement;
      barAt.push(bar.getBoundingClientRect().top - root.getBoundingClientRect().top);
      pageWidth = Math.max(pageWidth, document.documentElement.scrollWidth);
      return {
        title: part("title").textContent,
        shown: [...root.querySelectorAll(".orc-brick")].filter((block) => block.getBoundingClientRect().width).length,
        count: part("count").textContent,
        slider: Number(part("range").value),
        back: !part("prev").disabled,
        next: !part("next").disabled,
      };
    });
    return { places, pageWidth, barMoved: Math.max(...barAt) - Math.min(...barAt) };
  }, moves);

test("the story walks the same in both viewers, by button, keyboard, slider and Play", async ({ page }) => {
  test.setTimeout(90_000);
  await page.route(/^https:\/\/(?!cdn\.jsdelivr\.net\/npm\/bootstrap|code\.jquery)/, (route) => route.abort());
  await page.goto("/test/orchestrator-viewer-options", { waitUntil: "domcontentloaded" });

  const top = page.locator("#orc-top");
  const slider = top.locator(".orcv-range");
  const count = top.locator(".orcv-count");
  const [back, next, play] = ["prev", "next", "play"].map((name) => top.locator(`[data-orc="${name}"]`));

  await test.step("one set of data, two drawings, each with its parts in its own order and no title line", async () => {
    await expect(page.locator("#orc-data")).toHaveCount(1);
    await expect(page.locator(".orc-svg")).toHaveCount(2);
    await expect(page.locator(".orc-title, .orc-sub")).toHaveCount(0);
    const parts = (viewer: string) =>
      page.locator(`${viewer} .orcv-fig`).evaluate((figure) => [...figure.children].map((part) => part.className));
    expect(await parts("#orc-top")).toEqual(["orcv-bar", "orcv-story", "orcv-hint", "orcv-canvas"]);
    expect(await parts("#orc-between")).toEqual(["orcv-story", "orcv-bar", "orcv-hint", "orcv-canvas"]);
  });

  await test.step("both open on the whole stack, with a mark on the slider for each of the 11 places", async () => {
    for (const viewer of VIEWERS) {
      expect((await walk(page, viewer, ["look"])).places, viewer).toEqual([PLACES[0]]);
      const marks = await page
        .locator(`${viewer} .orcv-range`)
        .evaluate((range: HTMLInputElement) =>
          [...(range.list as HTMLDataListElement).options].map((mark) => [mark.value, mark.label]),
        );
      expect(marks, viewer).toEqual(STORY.map(([mark], n) => [String(n), mark]));
    }
  });

  // The work ledger is the block that arrives with "It forgets".
  const ledger = top.locator('.orc-brick[data-from="1"]');
  const arrival = () =>
    ledger.evaluate((el) => ({
      marked: el.classList.contains("orc-in"),
      moves: getComputedStyle(el).animationName,
      fades: getComputedStyle(el.querySelector("rect") as Element).transitionDuration,
    }));

  await test.step("a reader who asked for less motion gets the next block at once, without animation", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await next.click();
    await expect(ledger).toBeHidden();
    await next.click();
    await expect(ledger).toBeVisible();
    expect(await arrival()).toEqual({ marked: false, moves: "none", fades: "0s" });
  });

  await test.step("any other reader sees the block drop in", async () => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await back.click();
    await next.click();
    expect(await arrival()).toEqual({ marked: true, moves: "orc-drop", fades: "0.25s" });
  });

  await test.step("at every place: its title, its blocks, and the controls stay where they are", async () => {
    for (const viewer of VIEWERS) {
      const { places, barMoved } = await walk(page, viewer, [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
      expect(places, viewer).toEqual([...PLACES].reverse());
      expect(barMoved, viewer).toBeLessThan(1);
    }
  });

  await test.step("Next goes to the first block and Back returns to everything", async () => {
    await next.click();
    expect((await walk(page, "#orc-top", ["look"])).places).toEqual([PLACES[1]]);
    await back.click();
    expect((await walk(page, "#orc-top", ["look"])).places).toEqual([PLACES[0]]);
  });

  await test.step("ten times Next walks every block, once more wraps to the whole stack", async () => {
    const presses = Array.from({ length: 11 }, () => "next" as const);
    expect((await walk(page, "#orc-top", presses)).places).toEqual([...PLACES.slice(1), PLACES[0]]);
  });

  await test.step("on the slider the arrows, Home and End move, and a screen reader hears the title", async () => {
    await slider.focus();
    for (const [key, place] of [
      ["ArrowRight", 1],
      ["ArrowRight", 2],
      ["ArrowLeft", 1],
      ["End", 10],
      ["Home", 0],
    ] as const) {
      await page.keyboard.press(key);
      await expect(slider, key).toHaveAttribute("aria-valuetext", PLACES[place].title);
      expect((await walk(page, "#orc-top", ["look"])).places, key).toEqual([PLACES[place]]);
    }
  });

  await test.step("on a phone every control is 40 px high, the slider fills a row of its own, nothing moves", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator(".orc-svg[data-compact]")).toHaveCount(2);
    for (const viewer of VIEWERS) {
      const { barMoved, pageWidth } = await walk(page, viewer, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(barMoved, viewer).toBeLessThan(1);
      expect(pageWidth, viewer).toBe(390);
      const row = await page.locator(`${viewer} .orcv-bar`).evaluate((bar) => {
        const range = (bar.querySelector(".orcv-range") as HTMLElement).getBoundingClientRect();
        const buttons = [...bar.querySelectorAll("button")].map((button) => button.getBoundingClientRect());
        return {
          buttons: buttons.length,
          lowest: Math.min(range.height, ...buttons.map((button) => button.height)),
          belowButtons: range.top - Math.max(...buttons.map((button) => button.bottom)),
          unfilled: bar.clientWidth - range.width,
        };
      });
      expect(row.buttons, viewer).toBe(3);
      expect(row.lowest, viewer).toBeGreaterThanOrEqual(40);
      expect(row.belowButtons, viewer).toBeGreaterThanOrEqual(0);
      expect(row.unfilled, viewer).toBeLessThan(2);
    }
  });

  // From here the page's clock only moves when told to.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(3_600_000);
  const LONG = 20_000;

  await test.step("Play walks a block every 2.6 seconds, and Pause stops it where it is", async () => {
    await slider.press("Home");
    await play.click();
    await expect(play).toHaveText("Pause");
    await expect(count).toHaveText("block 0 of 9");
    await page.clock.runFor(2599);
    await expect(count).toHaveText("block 0 of 9");
    await page.clock.runFor(1);
    await expect(count).toHaveText("block 1 of 9");
    await page.clock.runFor(2600);
    await expect(count).toHaveText("block 2 of 9");
    await play.click();
    await expect(play).toHaveText("Play");
    await page.clock.runFor(LONG);
    await expect(count).toHaveText("block 2 of 9");
  });

  await test.step("moving the slider stops it too", async () => {
    await play.click();
    await slider.press("ArrowRight");
    await expect(play).toHaveText("Play");
    await page.clock.runFor(LONG);
    await expect(count).toHaveText("block 3 of 9");
  });

  await test.step("from the last block it ends on the whole stack and stops", async () => {
    await slider.press("End");
    await play.click();
    await page.clock.runFor(2600);
    await expect(count).toHaveText("the whole stack");
    await expect(play).toHaveText("Play");
    await page.clock.runFor(LONG);
    await expect(count).toHaveText("the whole stack");
  });
});
