// ABOUTME: Real-browser check of the comment bar: one 48 px icon at any width with Larry connected, over a menu that
// ABOUTME: fits at 320 px and with text at 200%; without a connection, icons on a phone and words on a wide screen.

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

// On localhost the tool takes https://localhost for the Cockpit; on any other host it knows of none.
async function open(page: Page, width: number, { scheme = "light" as "light" | "dark", connected = true } = {}) {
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
  if (!connected) await page.goto(page.url().replace("localhost", "127.0.0.1"));
  await expect(page.locator(BAR)).toBeVisible();
}
const openMenu = (page: Page) => page.locator("#blog-annot-more").click();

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

// Source: the request of 2026-12-29 that a connected bar not waste space: Chat and Talk one icon, the connection a dot.
for (const width of [320, 390, 1280])
  test(`with Larry connected, one icon in the corner at ${width} px, and the rest in a menu that fits`, async ({
    page,
  }) => {
    await open(page, width);
    const dot = page.locator("#blog-annot-larry-dot");
    await expect(dot).toHaveCSS("background-color", "rgb(47, 158, 68)");
    await expect(page.locator("#blog-annot-badge")).toHaveText("1");
    const [icon, ...others] = await fits(page, BAR, width);
    expect(others).toEqual([]);
    expect([icon.width, icon.height, icon.filled]).toEqual([48, 48, true]);
    expect(await page.locator(BAR).evaluate((bar) => bar.getBoundingClientRect().width)).toBe(48);
    expect(width - icon.right).toBeLessThanOrEqual(40);

    await openMenu(page);
    const menu = (await fits(page, "#blog-annot-rest", width)).map((b) => b.name);
    expect(menu).toEqual(["Larry: idle, ready", "Comments1 not sent", "Chat", "Talk"]);
    const talk = await page.locator("#blog-annot-talk").boundingBox();
    expect((talk?.y || 0) + (talk?.height || 0)).toBeLessThanOrEqual(icon.top);
    await bigText(page);
    await fits(page, BAR, width);

    await page.locator("#blog-annot-open").click();
    await expect(page.locator("#blog-annot-list")).toContainText("a cactus");
    await expect(page.locator("#blog-annot-rest")).toBeHidden();
  });

test("with Larry out of reach, the dot is red with a ! and the menu says so and offers the check", async ({ page }) => {
  await open(page, 390);
  await page.route("https://localhost/larry/status", (r) => r.abort());
  await page.evaluate(() => (window as any).blogAnnotate.refreshLarry());
  const mark = await page
    .locator("#blog-annot-larry-dot")
    .evaluate((dot) => [getComputedStyle(dot).backgroundColor, getComputedStyle(dot, "::before").content]);
  expect(mark).toEqual(["rgb(201, 42, 42)", '"!"']);
  await openMenu(page);
  await fits(page, BAR, 390);
  await expect(page.locator("#blog-annot-check")).toContainText("unreachable");
  await page.locator("#blog-annot-check").getByText("Check connection").click();
  await expect(page.locator("#blog-annot-check-list")).toBeVisible();
});

for (const scheme of ["light", "dark"] as const)
  test(`talking in ${scheme}: Send + next is the one filled button, and Discard is red enough to read`, async ({
    page,
  }) => {
    await open(page, 390, { scheme });
    await openMenu(page);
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

// Source: the same request: a visitor without a connection sees no more than before it.
test("without a connection a phone has More and Chat in one row, and the rest in More", async ({ page }) => {
  await open(page, 390, { connected: false });
  const row = await fits(page, BAR, 390);
  expect(row.map((b) => b.name)).toEqual(["More, 1 comment not sent", "Chat"]);
  expect(new Set(row.map((b) => b.top)).size).toBe(1);
  await openMenu(page);
  expect(await fits(page, "#blog-annot-rest", 390)).toHaveLength(4);
  await expect(page.locator("#blog-annot-send")).toHaveText("Send 1 comment");
  await expect(page.locator("#blog-annot-connect")).toBeVisible();
});

test("without a connection a wide screen has it all in the bar, in words, with no More", async ({ page }) => {
  await open(page, 1280, { connected: false });
  await expect(page.locator("#blog-annot-more")).toBeHidden();
  const row = await fits(page, BAR, 1280);
  expect(row).toHaveLength(5);
  expect(new Set(row.map((b) => b.top)).size).toBe(1);
  await expect(page.locator("#blog-annot-count")).toHaveText("Review (1)");
});

test("by keyboard the icon shows its name, Enter opens the menu, Tab goes into it and Escape leaves it", async ({
  page,
}) => {
  await open(page, 390);
  await expect(page.locator("#blog-annot-larry-dot")).toHaveAttribute("data-state", "idle");
  const more = page.locator("#blog-annot-more");
  const named = () => more.evaluate((b) => getComputedStyle(b, "::after").content);
  await page.keyboard.press("Tab"); // so that focus counts as the keyboard's
  await more.focus();
  expect(await named()).toBe('"Chat and Talk, 1 comment not sent, Larry: idle, ready"');
  await page.keyboard.press("Enter");
  expect(await named()).toBe("none"); // the menu is where the name would be
  await page.keyboard.press("Tab");
  await expect(page.locator("#blog-annot-check")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await expect(page.locator("#blog-annot-rest")).toBeHidden();
});
