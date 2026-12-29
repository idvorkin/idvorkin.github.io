// ABOUTME: Comments drawn on the page: the bubble beside the commented words, their highlight, and what a bubble opens.
// ABOUTME: Once on a real post, by hand; the rest on small pages of their own. Nothing reaches a Cockpit.
import type { Locator } from "@playwright/test";
import { type Page, expect, test } from "./base-test";

const bubbles = (page: Page) => page.locator("#blog-annot-marks .bam");
const bubbleOn = (page: Page, words: string) => page.getByRole("button", { name: `comment on: ${words}` });
const popup = (page: Page) => page.getByRole("dialog", { name: "Your comment" });
// how many wait to be sent, as the bar's menu puts it
const waiting = (page: Page) => page.locator("#blog-annot-more-count");

// The words with the comments' highlight ("blog-annot"), or that of an open or a sent one.
const highlighted = (page: Page, name = "blog-annot") =>
  page.evaluate((n) => Array.from((CSS as any).highlights.get(n) as Set<Range>, String), name);

// On localhost the tool takes https://localhost for the Cockpit.
test.beforeEach(({ page }) =>
  page.route(
    (url) => url.protocol === "https:",
    (route) => route.abort(),
  ),
);

test("a comment on a post is shown, kept, changed and deleted", async ({ page }) => {
  const words = "his trusty folding bike at his feet";
  const note = "<b>needs</b> an example";

  await test.step("selected words get a bubble and a highlight, and the post itself stays as it was", async () => {
    await page.goto("/eulogy?annotate=1", { waitUntil: "domcontentloaded" });
    const post = page.locator("#content-holder");
    const before = await post.innerHTML();
    const [from, to] = await post.evaluate((root, quote) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let text = walker.nextNode() as Text | null;
      while (text && !text.data.includes(quote)) text = walker.nextNode() as Text | null;
      if (!text) throw new Error(`the post no longer says "${quote}"`);
      const range = document.createRange();
      range.setStart(text, text.data.indexOf(quote));
      range.setEnd(text, text.data.indexOf(quote) + quote.length);
      text.parentElement?.scrollIntoView({ block: "center", behavior: "instant" });
      const rects = Array.from(range.getClientRects());
      const [first, last] = [rects[0], rects[rects.length - 1]];
      return [
        { x: first.left + 1, y: first.top + first.height / 2 },
        { x: last.right - 1, y: last.top + last.height / 2 },
      ];
    }, words);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 3 });
    await page.mouse.up();
    await page.locator("#blog-annot-btn").click();
    await page.locator("#blog-annot-text").fill(note);
    await page.locator("#blog-annot-send-one").click();
    await expect(bubbles(page)).toHaveCount(1);
    await expect(bubbleOn(page, words)).toBeVisible();
    expect(await highlighted(page)).toEqual([words]);
    expect(await post.innerHTML()).toBe(before);
  });

  await test.step("after a reload its bubble shows it as plain text, and Escape goes back to the bubble", async () => {
    await page.reload({ waitUntil: "domcontentloaded" });
    await bubbleOn(page, words).click();
    await expect(popup(page).locator("p")).toHaveText(note);
    await expect(popup(page).locator("b")).toHaveCount(0);
    expect(await highlighted(page, "blog-annot-open")).toEqual([words]);
    await page.keyboard.press("Escape");
    await expect(popup(page)).toHaveCount(0);
    await expect(bubbleOn(page, words)).toBeFocused();
  });

  await test.step("by keyboard: Enter opens it, Tab and Enter edit it, and the bubble shows the new words, not sent yet", async () => {
    await page.keyboard.press("Enter");
    await expect(popup(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.locator("#blog-annot-text")).toHaveValue(note);
    await page.locator("#blog-annot-text").fill("name the bike");
    await page.locator("#blog-annot-send-one").click();
    await bubbleOn(page, words).click();
    await expect(popup(page).locator("p")).toHaveText("name the bike");
    await expect(popup(page).locator("span")).toHaveText("not sent"); // the Cockpit is away
  });

  await test.step("Delete, confirmed, takes bubble and highlight away", async () => {
    page.once("dialog", (dialog) => dialog.accept());
    await popup(page).getByRole("button", { name: "Delete" }).click();
    await expect(bubbles(page)).toHaveCount(0);
    expect(await highlighted(page)).toEqual([]);
    await expect(waiting(page)).toHaveText("");
  });
});

test("comments stay with their words on a 360 px screen", async ({ page }) => {
  const twentyWords = "It was a day in May and the sun was up and so was he as he set off on";
  const notes = [
    { quote: twentyWords, comment: "This goes on for a while. ".repeat(20) },
    { quote: "over the old stone wall", comment: "longer" },
    { quote: "stone wall", comment: "shorter" },
    { quote: "the garden gate", prefix: "Later he stood at ", suffix: " again.", comment: "the second one" },
    { quote: "the shed", comment: "in a section" },
    { quote: "words that were taken out", comment: "too late" },
    { quote: "Later he stood", permalink: "/elsewhere", comment: "not here" },
  ];
  const shown = [twentyWords, "over the old stone wall", "stone wall", "the garden gate", "the shed"];
  await page.addInitScript(
    (buffer) => {
      if (localStorage.getItem("blogAnnotate")) return;
      localStorage.setItem("blogAnnotate", "1");
      localStorage.setItem("blogAnnotateBuffer", JSON.stringify(buffer));
    },
    notes.map((note, i) => ({ permalink: "/marks", prefix: "", suffix: "", intent: "note", ts: `t${i}`, ...note })),
  );
  await page.route("**/marks", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><meta charset="utf-8"><title>Marks</title>
        <main style="padding:60px 20px">
        <p style="text-align:right">${twentyWords}</p>
        <p>He climbed over the old stone wall and left.</p>
        <p id="first">He opened the garden gate and went in.</p>
        <p id="second">Later he stood at the garden gate again.</p>
        <button type="button" onclick="section.hidden = !section.hidden">Fold</button>
        <p id="section">He never found the shed.</p>
        </main><script src="/assets/js/annotate.js"></script>`,
    }),
  );
  const names = () => bubbles(page).evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")));
  const labels = shown.map((quote) => `Comment on: ${quote}`);
  const box = async (words: string) => {
    const rect = await bubbleOn(page, words).boundingBox();
    if (!rect) throw new Error(`no bubble on "${words}"`);
    return rect;
  };

  await test.step("only words that are on this page have a bubble", async () => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/marks", { waitUntil: "domcontentloaded" });
    await expect.poll(names).toEqual(labels);
  });

  await test.step("two comments that end at the same place have bubbles beside each other", async () => {
    const [a, b] = [await box("over the old stone wall"), await box("stone wall")];
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(15);
  });

  await test.step("of the same words twice, the place the comment was made is marked", async () => {
    const marked = await page.evaluate(() =>
      Array.from((CSS as any).highlights.get("blog-annot") as Set<Range>)
        .filter((range) => String(range) === "the garden gate")
        .map((range) => range.startContainer.parentElement?.id),
    );
    expect(marked).toEqual(["second"]);
  });

  await test.step("bubble and long comment are inside the screen, and the page is not pushed sideways", async () => {
    await bubbleOn(page, twentyWords).click();
    for (const part of [bubbleOn(page, twentyWords), popup(page)]) {
      const rect = await part.boundingBox();
      expect(rect?.x).toBeGreaterThanOrEqual(0);
      expect((rect?.x ?? 0) + (rect?.width ?? 0)).toBeLessThanOrEqual(360);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    await page.keyboard.press("Escape");
  });

  await test.step("folding a section away takes its bubble along, and unfolding brings it back", async () => {
    const fold = page.getByRole("button", { name: "Fold" });
    await fold.click();
    await expect(bubbleOn(page, "the shed")).toHaveCount(0);
    await fold.click();
    await expect(bubbleOn(page, "the shed")).toBeVisible();
  });

  await test.step("Comments switched off shows nothing, and switched on shows them again", async () => {
    const toggle = page.locator("#blog-annot-toggle");
    await toggle.click();
    await expect(bubbles(page)).toHaveCount(0);
    expect(await highlighted(page)).toEqual([]);
    await toggle.click();
    await expect.poll(names).toEqual(labels);
    expect(await highlighted(page)).toEqual(shown);
  });

  await test.step("the review list says which comment has lost its words", async () => {
    await page.locator("#blog-annot-more").click();
    await page.locator("#blog-annot-open").click();
    const lost = page.locator("#blog-annot-list li", { hasText: "This text is no longer on the page." });
    await expect(lost).toHaveCount(1);
    await expect(lost).toContainText("words that were taken out");
    await page.locator("#blog-annot-close").click();
  });

  await test.step("a sent comment is grey and can only be closed, until the page is opened again", async () => {
    await page.route("https://localhost/blog-review", (route) =>
      route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { ok: true } }),
    );
    await page.locator("#blog-annot-more").click();
    await page.locator("#blog-annot-open").click();
    await page.locator("#blog-annot-send-all").click();
    await expect(page.locator("#blog-annot-marks .bam[data-sent]")).toHaveCount(5);
    await bubbleOn(page, "the shed").click();
    await expect(popup(page).getByRole("button")).toHaveText(["Close"]);
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(waiting(page)).toHaveText("");
    await expect(bubbles(page)).toHaveCount(0);
  });
});

// For a bug: closing a section left its comment's bubble on the page, beside nothing.
test("closing a <details> takes the bubbles of its words along, and opening it brings them back", async ({ page }) => {
  const across = "get in Ask at the farm";
  const notes = [
    { quote: "the spare key" },
    { quote: "under the blue pot" },
    { quote: "the garden gate", kind: "picture" },
    { quote: across },
    { quote: "behind you" },
  ];
  await page.addInitScript(
    (buffer) => {
      localStorage.setItem("blogAnnotate", "1");
      localStorage.setItem("blogAnnotateBuffer", JSON.stringify(buffer));
      (window as any).blogAnnotateSettings = { targets: "[data-comment]" };
    },
    notes.map((note, i) => ({
      permalink: "/folds",
      prefix: "",
      suffix: "",
      intent: "note",
      ts: `t${i}`,
      comment: "is this still so?",
      ...note,
    })),
  );
  await page.route("**/folds", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><meta charset="utf-8"><title>Folds</title>
        <main style="padding:60px 20px;height:400px">
        <details open>
        <summary>How to get in</summary>
        <p style="margin-top:80px">Ask at the farm. They keep the spare key.</p>
        It may also be under the blue pot.
        <p data-comment="picture" data-quote="the garden gate">A drawing</p>
        </details>
        <p>Close the gate <span style="display:contents">behind you</span>.</p>
        </main><script src="/assets/js/annotate.js"></script>`,
    }),
  );
  const names = () => bubbles(page).evaluateAll((all) => all.map((b) => b.getAttribute("aria-label")).sort());
  const labels = notes.map((note) => `Comment on: ${note.quote}`).sort();
  const summary = page.locator("summary");
  await page.goto("/folds", { waitUntil: "domcontentloaded" });
  await expect.poll(names).toEqual(labels);

  await summary.click();
  await expect.poll(names).toEqual(["Comment on: behind you", `Comment on: ${across}`]);
  const top = (part: Locator) => part.evaluate((el) => el.getBoundingClientRect().top);
  expect(Math.abs((await top(bubbleOn(page, across))) - (await top(summary)))).toBeLessThan(20); // by the words that still show

  await summary.click();
  await expect.poll(names).toEqual(labels);
});
