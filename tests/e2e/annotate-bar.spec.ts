// ABOUTME: Real-browser check of the comment bar on a phone: three 44 px icons in one row, one of them filled, More
// ABOUTME: holding the rest, and nothing sticking out at 320 or 390 px, with text at 200% too.

import { type Page, expect as baseExpect, test } from "./base-test";

const expect = baseExpect.configure({ timeout: 20_000 });
test.describe.configure({ timeout: 90_000 });
test.use({
  actionTimeout: 20_000,
  permissions: ["microphone"],
  launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
});

const BAR = "#blog-annot-pill";
const BOX = "#blog-annot-talkbox";

async function open(page: Page, width: number, scheme: "light" | "dark" = "light") {
  await page.setViewportSize({ width, height: 844 });
  await page.emulateMedia({ colorScheme: scheme });
  const cors = { "Access-Control-Allow-Origin": "*" };
  await page.route("https://localhost/**", (r) => r.fulfill({ status: 503, headers: cors, body: "" }));
  await page.route("https://localhost/larry/status", (r) => r.fulfill({ headers: cors, json: { state: "idle" } }));
  await page.route("https://localhost/assets/textbox.js", (r) => r.abort());
  await page.route("https://api.github.com/**", (r) => r.abort());
  await page.addInitScript(() => {
    const ts = "2026-01-01T00:00:00.000Z";
    localStorage.setItem(
      "blogAnnotateBuffer",
      JSON.stringify([{ permalink: "/x", quote: "a cactus", comment: "shorter", ts }]),
    );
  });
  await page.goto("/eulogy?annotate=1");
  await expect(page.locator("#blog-annot-talk")).toBeVisible();
}

// What a person can tap in `root`, with its fill.
const buttons = (page: Page, root: string) =>
  page.locator(root).evaluate((el) =>
    [...el.querySelectorAll("button")]
      .map((b) => ({ b, r: b.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0)
      .map(({ b, r }) => ({
        name: b.getAttribute("aria-label") || b.textContent,
        left: r.left,
        right: r.right,
        top: r.top,
        width: r.width,
        height: r.height,
        filled: getComputedStyle(b).backgroundColor === "rgb(11, 94, 215)",
      })),
  );

// Text alone at 200%, as a phone's text size setting does it.
const bigText = (page: Page) =>
  page.evaluate((roots) => {
    const all = [...document.querySelectorAll<HTMLElement>(roots)];
    const sizes = all.map((e) => Number.parseFloat(getComputedStyle(e).fontSize));
    all.forEach((e, i) => {
      e.style.fontSize = `${sizes[i] * 2}px`;
      e.style.lineHeight = "1.3";
    });
  }, `${BAR}, ${BAR} *, ${BOX}, ${BOX} *`);

async function fits(page: Page, root: string, width: number) {
  const all = await buttons(page, root);
  expect(all.length).toBeGreaterThan(0);
  for (const b of all) {
    expect(b.left, b.name || "").toBeGreaterThanOrEqual(0);
    expect(b.right, b.name || "").toBeLessThanOrEqual(width);
    expect(b.width, b.name || "").toBeGreaterThanOrEqual(44);
    expect(b.height, b.name || "").toBeGreaterThanOrEqual(44);
  }
  return all;
}

for (const width of [320, 390])
  test(`one row of icons at ${width} px, Talk the one filled, the rest in More`, async ({ page }) => {
    await open(page, width);
    const row = await fits(page, BAR, width);
    expect(row.map((b) => b.name)).toEqual(["More, 1 comment not sent", "Chat", "Talk"]);
    expect(new Set(row.map((b) => b.top)).size).toBe(1);
    expect(row.filter((b) => b.filled).map((b) => b.name)).toEqual(["Talk"]);

    await page.locator("#blog-annot-more").click();
    const all = await fits(page, BAR, width);
    expect(all).toHaveLength(6);
    expect(all.filter((b) => b.filled)).toHaveLength(1);
    await expect(page.locator("#blog-annot-send")).toHaveText("Send 1 comment");
    await expect(page.locator("#blog-annot-check")).toContainText("Larry: idle, ready");
    await bigText(page);
    await fits(page, BAR, width);

    await page.locator("#blog-annot-open").click();
    await expect(page.locator("#blog-annot-list")).toContainText("a cactus");
    await expect(page.locator("#blog-annot-send")).toBeHidden();
  });

for (const scheme of ["light", "dark"] as const)
  test(`talking in ${scheme}: Send + next is the one filled button, and Discard is red enough to read`, async ({
    page,
  }) => {
    await open(page, 390, scheme);
    await page.locator("#blog-annot-talk").click();
    await expect(page.locator(`${BOX} .bat-next`)).toBeVisible();
    const row = await fits(page, `${BOX} .bat-row`, 390);
    expect(row.map((b) => b.name)).toEqual(["Discard", "Stop and send", "Send + next"]);
    expect(row.filter((b) => b.filled).map((b) => b.name)).toEqual(["Send + next"]);
    // No words, but never taken for the plain send arrow: two icons, and twice as wide.
    const next = page.locator(`${BOX} .bat-next`);
    await expect(next).toHaveAttribute("title", "Send + next");
    await expect(next.locator("svg")).toHaveCount(2);
    expect((await next.locator(".ba-w").boundingBox())?.width).toBeLessThanOrEqual(1);
    expect(row[2].width).toBeGreaterThanOrEqual(2 * row[1].width);
    for (let i = 1; i < row.length; i++) expect(row[i].left - row[i - 1].right).toBeGreaterThanOrEqual(12);

    const { contrast, red } = await page.locator(BOX).evaluate((box) => {
      const ctx = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
      const rgb = (color: string) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
      };
      const light = (c: number[]) => {
        const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ink = rgb(getComputedStyle(box.querySelector(".bat-discard") as Element).color);
      const two = [light(ink), light(rgb(getComputedStyle(box).backgroundColor))].sort((a, b) => b - a);
      return { contrast: (two[0] + 0.05) / (two[1] + 0.05), red: ink[0] - Math.max(ink[1], ink[2]) };
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
    expect(red).toBeGreaterThan(80);

    await bigText(page);
    await fits(page, BOX, 390);
    await page.setViewportSize({ width: 320, height: 844 });
    await page.locator(`${BOX} .bat-discard`).click();
    await expect(page.locator(`${BOX} .bat-discard`)).toHaveText("Really discard?");
    await fits(page, BOX, 320);
  });

test("a wide screen has it all in the bar, in words, with no More", async ({ page }) => {
  await open(page, 1280);
  await expect(page.locator("#blog-annot-more")).toBeHidden();
  const row = await fits(page, BAR, 1280);
  expect(row).toHaveLength(5);
  expect(new Set(row.map((b) => b.top)).size).toBe(1);
  expect(row.filter((b) => b.filled).map((b) => b.name)).toEqual(["Talk"]);
  await expect(page.locator("#blog-annot-count")).toHaveText("Review (1)");
});

test("the keyboard shows an icon's name", async ({ page }) => {
  await open(page, 390);
  await page.locator("#blog-annot-more").focus();
  await page.keyboard.press("Tab");
  const name = await page
    .locator("#blog-annot-chat-toggle")
    .evaluate((b) => [document.activeElement === b, getComputedStyle(b, "::after").content]);
  expect(name).toEqual([true, '"Chat"']);
});
