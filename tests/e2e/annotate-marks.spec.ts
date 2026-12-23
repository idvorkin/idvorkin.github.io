// ABOUTME: Saved comments show on the page: a highlight on the quote and a bubble that pops the note up, with edit
// ABOUTME: and delete. Also repeats, overlaps, lost quotes, folded sections, phone width, sent notes, and the off state.

import { type Page, expect, test } from "./base-test";

const POST = "/eulogy";

type Note = { quote: string; prefix?: string; suffix?: string; comment: string; ts?: string; permalink?: string };

/** The page's own text for the first paragraphs, so the test does not depend on the post's wording. */
async function words(page: Page, para: number, from: number, to: number): Promise<string> {
  return page.evaluate(
    ([p, a, b]) => {
      const long = [...document.querySelectorAll("#content-holder p")].filter(
        (e) => (e.textContent ?? "").trim().split(/\s+/).length > 25 && e.getClientRects().length > 0,
      );
      return (long[p].textContent ?? "").trim().split(/\s+/).slice(a, b).join(" ");
    },
    [para, from, to],
  );
}

async function seed(page: Page, notes: Note[]) {
  await page.evaluate((list) => {
    const permalink = document.getElementById("blog-annot-meta")?.dataset.permalink;
    localStorage.setItem(
      "blogAnnotateBuffer",
      JSON.stringify(
        list.map((n, i) => ({
          permalink,
          origin: location.origin,
          prefix: "",
          suffix: "",
          intent: "note",
          ts: `2026-12-23T10:00:0${i}.000Z`,
          ...n,
        })),
      ),
    );
  }, notes);
  await page.reload();
}

const highlighted = (page: Page, name = "blog-annot") =>
  page.evaluate(
    (n) =>
      [...((CSS as any).highlights.get(n) ?? [])].map((r: any) => r.toString().replace(/\s+/g, " ").trim()) as string[],
    name,
  );
const bubbles = (page: Page) => page.locator("#blog-annot-marks .bam");
const pop = (page: Page) => page.locator("#blog-annot-pop");

test.describe("annotate notes on the page", () => {
  test.beforeEach(async ({ page }) => {
    // Never reach the Cockpit or GitHub from a test.
    await page.route("**/larry/**", (r) => r.fulfill({ status: 503, body: "" }));
    await page.route("**/page-chat**", (r) => r.fulfill({ status: 503, body: "" }));
    await page.route("**/blog-review**", (r) => r.fulfill({ status: 503, body: "" }));
    await page.route("https://api.github.com/**", (r) => r.abort());
    await page.goto(`${POST}?annotate=1`);
    await page.evaluate(() => {
      localStorage.setItem("blogAnnotateBuffer", "[]");
      localStorage.setItem("blogAnnotateToChat", "0");
    });
    await page.goto(POST);
  });

  test("a saved note shows at once, pops up as plain text, and survives a reload", async ({ page }) => {
    const before = await page.locator("#content-holder").innerHTML();
    const quote = await words(page, 0, 3, 9);
    await page.evaluate((q) => {
      const p = [...document.querySelectorAll("#content-holder p")].find((e) =>
        (e.textContent ?? "").replace(/\s+/g, " ").includes(q),
      ) as HTMLElement;
      const range = document.createRange();
      range.selectNodeContents(p);
      const sel = getSelection() as Selection;
      sel.removeAllRanges();
      sel.addRange(range);
      document.dispatchEvent(new MouseEvent("mouseup"));
    }, quote);
    await page.locator("#blog-annot-btn").click();
    await page.keyboard.type("<b>needs</b> an example");
    await page.locator("#blog-annot-save").click();
    await expect(bubbles(page)).toHaveCount(1);
    expect((await highlighted(page))[0]).toContain(quote);
    expect(await page.locator("#content-holder").innerHTML()).toBe(before);

    await page.reload();
    await expect(bubbles(page)).toHaveCount(1);
    await bubbles(page).click();
    await expect(pop(page).locator("p")).toHaveText("<b>needs</b> an example");
    await expect(pop(page).locator("b")).toHaveCount(0);
    expect(await highlighted(page, "blog-annot-open")).toHaveLength(1);
    await page.keyboard.press("Escape");
    await expect(pop(page)).toHaveCount(0);
    await expect(bubbles(page)).toBeFocused();
  });

  test("the keyboard opens a note, edits it and deletes it", async ({ page }) => {
    await seed(page, [{ quote: await words(page, 0, 0, 5), comment: "first" }]);
    await bubbles(page).focus();
    await page.keyboard.press("Enter");
    await expect(pop(page)).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.locator("#blog-annot-text")).toHaveValue("first");
    await expect(page.locator("#blog-annot-tochat")).toHaveCount(0);
    await page.locator("#blog-annot-text").fill("second");
    await page.locator('#blog-annot-intents [data-intent="fix"]').click();
    await page.locator("#blog-annot-save").click();
    await bubbles(page).click();
    await expect(pop(page).locator("p")).toHaveText("second");
    await expect(pop(page).locator("span")).toHaveText("fix");
    page.once("dialog", (d) => d.accept());
    await pop(page).getByRole("button", { name: "Delete" }).click();
    await expect(bubbles(page)).toHaveCount(0);
    await expect(page.locator("#blog-annot-count")).toHaveText("Review (0)");
    expect(await highlighted(page)).toEqual([]);
  });

  test("overlapping quotes each get a bubble, and a lost quote is said in the review", async ({ page }) => {
    await seed(page, [
      { quote: await words(page, 0, 2, 8), comment: "one" },
      { quote: await words(page, 0, 4, 8), comment: "two" },
      { quote: "words that were never on this page", comment: "lost" },
      { quote: await words(page, 0, 0, 3), comment: "elsewhere", permalink: "/another-post" },
    ]);
    await expect(bubbles(page)).toHaveCount(2);
    const [a, b] = await Promise.all([bubbles(page).nth(0).boundingBox(), bubbles(page).nth(1).boundingBox()]);
    expect(Math.abs((a?.x ?? 0) - (b?.x ?? 0)) + Math.abs((a?.y ?? 0) - (b?.y ?? 0))).toBeGreaterThan(15);
    await page.locator("#blog-annot-open").click();
    await expect(page.locator("#blog-annot-list small")).toHaveCount(1);
  });

  test("of a repeated quote, the marked one is where the note was made", async ({ page }) => {
    await page.route(`**${POST}*`, async (route) => {
      const res = await route.fetch();
      const body = (await res.text()).replace(
        /(<div[^>]*id="content-holder"[^>]*>)/,
        "$1<p>alpha one: say it again, please. beta two: say it again, thanks.</p>",
      );
      await route.fulfill({ response: res, body });
    });
    await seed(page, [{ quote: "say it again", prefix: "beta two: ", suffix: ", thanks.", comment: "second one" }]);
    await expect(bubbles(page)).toHaveCount(1);
    const at = await page.evaluate(() => {
      const r = [...(CSS as any).highlights.get("blog-annot")][0] as Range;
      return r.startOffset;
    });
    expect(at).toBeGreaterThan(30);
  });

  test("off with Comments mode, back with it", async ({ page }) => {
    await seed(page, [{ quote: await words(page, 0, 0, 5), comment: "x" }]);
    await expect(bubbles(page)).toBeVisible();
    await page.evaluate(() => (window as any).blogAnnotate.set(false));
    await expect(page.locator("#blog-annot-marks .bam:visible")).toHaveCount(0);
    expect(await highlighted(page)).toEqual([]);
    await page.evaluate(() => (window as any).blogAnnotate.set(true));
    await expect(bubbles(page)).toBeVisible();
  });

  test("on a phone the bubble and its note stay on the screen", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await seed(page, [{ quote: await words(page, 0, 0, 20), comment: "a long note ".repeat(20) }]);
    await bubbles(page).click();
    for (const box of [await bubbles(page).boundingBox(), await pop(page).boundingBox()]) {
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(360);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  });

  test("a folded section hides its bubble; a sent note turns grey until the reload", async ({ page }) => {
    await seed(page, [{ quote: await words(page, 0, 0, 5), comment: "x" }]);
    await expect(bubbles(page)).toHaveCount(1);
    await page.evaluate(() => {
      (document.getElementById("content-holder") as HTMLElement).style.display = "none";
    });
    await expect(bubbles(page)).toHaveCount(0);
    await page.evaluate(() => {
      (document.getElementById("content-holder") as HTMLElement).style.display = "";
    });
    await expect(bubbles(page)).toHaveCount(1);

    await page.unroute("**/blog-review**");
    await page.route("**/blog-review**", (r) =>
      r.fulfill({
        status: 200,
        body: "{}",
        headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" },
      }),
    );
    await page.locator("#blog-annot-send").click();
    await expect(page.locator("#blog-annot-marks .bam[data-sent]")).toHaveCount(1);
    await bubbles(page).click();
    await expect(pop(page).getByRole("button")).toHaveText(["Close"]);
    await page.reload();
    await expect(page.locator("#blog-annot-count")).toHaveText("Review (0)");
    await expect(bubbles(page)).toHaveCount(0);
  });
});
