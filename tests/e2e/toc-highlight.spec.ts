// ABOUTME: Scrolls whole pages to check that the table of contents marks the section being read, without page errors.
// ABOUTME: Needs a real browser for layout and scrolling; the choice of section is unit tested in vitest.
import { type Page, expect, test } from "./base-test";

const SIDEBAR_LINKS = '#ui-toc-affix a.nav-link[href^="#"]';

function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

/** Scrolls to the bottom in steps, one frame each. Instant: the site's smooth scrolling would lag behind. */
async function scrollToBottom(page: Page) {
  await page.evaluate(async () => {
    const step = window.innerHeight / 2;
    for (let top = 0; top < document.documentElement.scrollHeight; top += step) {
      window.scrollTo({ top, behavior: "instant" });
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
  });
}

/** Ids of the TOC headings that have room below them to reach the top of the window. */
async function reachableHeadingIds(page: Page): Promise<string[]> {
  return page.locator(SIDEBAR_LINKS).evaluateAll((links) =>
    links
      .map((link) => (link.getAttribute("href") ?? "").slice(1))
      .filter((id) => {
        const heading = document.getElementById(id);
        if (!heading) return false;
        const top = heading.getBoundingClientRect().top + window.scrollY;
        return top < document.documentElement.scrollHeight - window.innerHeight - 200;
      }),
  );
}

async function scrollToHeading(page: Page, id: string) {
  await page.evaluate((target) => document.getElementById(target)?.scrollIntoView({ behavior: "instant" }), id);
}

test.describe("Table of contents highlight", () => {
  // /the-den has headings that start with a digit, /tags has headings with a blank id, / has no TOC entries.
  for (const path of ["/manager-book", "/eulogy", "/todo_enjoy", "/happy", "/the-den", "/tags", "/"]) {
    test(`${path} scrolls end to end without page errors`, async ({ page }) => {
      const errors = collectPageErrors(page);
      await page.goto(path);
      await scrollToBottom(page);
      expect(errors).toEqual([]);
    });
  }

  test("the sidebar marks the section being read and keeps it in view", async ({ page }) => {
    await page.goto("/manager-book");
    await expect(page.locator(SIDEBAR_LINKS).first()).toBeVisible();
    const ids = await reachableHeadingIds(page);

    for (const id of [ids[1], ids[Math.floor(ids.length / 2)], ids[ids.length - 1]]) {
      await scrollToHeading(page, id);
      const active = page.locator("#ui-toc-affix a.active");
      await expect(active).toHaveCount(1);
      await expect(active).toHaveAttribute("href", `#${id}`);
      await expect(active).toBeInViewport();
    }
  });

  test("a heading that starts with a digit is marked", async ({ page }) => {
    await page.goto("/the-den");
    await expect(page.locator(SIDEBAR_LINKS).first()).toBeVisible();
    const id = (await reachableHeadingIds(page)).find((candidate) => /^\d/.test(candidate)) ?? "";
    expect(id).not.toBe("");

    await scrollToHeading(page, id);
    await expect(page.locator("#ui-toc-affix a.active")).toHaveAttribute("href", `#${id}`);
  });

  test("the phone menu marks the section being read", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/eulogy");
    await expect(page.locator("#ui-toc a.nav-link").first()).toBeAttached();
    const ids = await reachableHeadingIds(page);
    await scrollToHeading(page, ids[2]);
    await page.locator("#tocLabel").click();
    await expect(page.locator("#ui-toc a.active")).toBeVisible();
    await expect(page.locator("#ui-toc a.active")).toHaveAttribute("href", `#${ids[2]}`);
  });
});
