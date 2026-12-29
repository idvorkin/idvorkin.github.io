// ABOUTME: The comment tool in a closed shadow root, on a page with a strict policy that tries to hear it:
// ABOUTME: see FOR A LOADER THAT IS NOT A PAGE in assets/js/annotate.js. A real browser's selection, focus and wheel.

import { readFileSync } from "node:fs";
import { type Page, expect, test } from "./base-test";

const SRC = readFileSync("assets/js/annotate.js", "utf8");
const URL_ = "https://strict.example/story";
const HTML = `<!doctype html><title>Strict</title><main><p>The quick brown fox jumps over it.</p></main>
<script nonce="n">
  window.heard = [];
  for (const type of ["keydown", "wheel", "dragover", "drop"])
    document.addEventListener(type, (e) => heard.push(type + (e.key ? ":" + e.key : "")));
</script>`;

async function open(page: Page) {
  await page.route("https://strict.example/**", (r) =>
    r.fulfill({
      contentType: "text/html",
      headers: { "content-security-policy": "default-src 'none'; script-src 'nonce-n'; style-src 'nonce-n'" },
      body: HTML,
    }),
  );
  await page.goto(URL_);
  await page.evaluate((src) => {
    const w = window as any;
    const host = document.createElement("div");
    // as the browser helper's own element is
    host.style.setProperty("user-select", "none", "important");
    document.documentElement.appendChild(host);
    w.annotateRoot = w.root = host.attachShadow({ mode: "closed" });
    let cards: unknown;
    w.asCards = async () => {
      cards = [{ id: "q1", title: "Which?", state: "answered", says: "Answered", rows: ["q1", "l1"], answer: "l1" }];
      await w.blogAnnotate.chat.poll();
    };
    w.sent = [];
    w.annotateTransport = {
      send: async (m: { id: string; text: string }) => {
        w.sent.push(m.text.split("\n")[0]);
        return { ok: true, messages: [{ id: m.id }] };
      },
      read: async () => ({
        ok: true,
        messages: [
          { id: "q1", who: "igor", text: "Which?" },
          { id: "l1", who: "larry", text: "the private answer" },
        ],
        cards,
      }),
    };
    const run = document.createElement("script");
    run.nonce = "n";
    run.textContent = src;
    document.head.appendChild(run);
  }, SRC);
}

const center = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const r = (window as any).root.querySelector(s).getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2] as const;
  }, selector);

// Asked for 2026-12-28: the tool's text selects and copies the normal way, with no Copy button on an answer.
test("an answer selects and copies with the mouse and the keys, as any text does", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page);
  await page.evaluate(async () => {
    const w = window as any;
    await w.blogAnnotate.chat.open();
    w.root.querySelector("#blog-annot-chat-text").value = "hello";
    await w.blogAnnotate.chat.send();
    await w.blogAnnotate.chat.poll();
  });
  for (const answer of [".bac-msg[data-who=larry]", ".baq-answer"]) {
    if (answer === ".baq-answer") await page.evaluate(() => (window as any).asCards());
    const [left, right, y] = await page.evaluate((s) => {
      const el = (window as any).root.querySelector(s);
      const words = document.createRange();
      words.selectNodeContents(el);
      const r = words.getClientRects()[0];
      return [r.left, r.right, r.top + r.height / 2];
    }, answer);
    await page.mouse.move(left + 1, y);
    await page.mouse.down();
    await page.mouse.move(right + 4, y, { steps: 5 });
    await page.mouse.up();
    await page.keyboard.press("ControlOrMeta+c");
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("the private answer");
    await page.waitForTimeout(500); // past the wait after which selected words get their Comment bubble
    expect(await page.evaluate(() => (window as any).root.querySelector("#blog-annot-btn").style.display)).not.toBe(
      "block",
    );
    await page.evaluate(() => navigator.clipboard.writeText(""));
  }
});

async function openNote(page: Page) {
  await page.locator("main p").dblclick({ position: { x: 60, y: 8 } });
  await expect
    .poll(() => page.evaluate(() => (window as any).root.querySelector("#blog-annot-btn").style.display))
    .toBe("block");
  await page.mouse.click(...(await center(page, "#blog-annot-btn")));
}

// Source: the request of 2026-12-29 that Enter twice sends, and the extension's rule that a page can't press Send.
test("a page can write in the note box but not make it send; two presses of Enter do", async ({ page }) => {
  await open(page);
  await openNote(page);
  await page.keyboard.type("mine");
  await page.evaluate(() => {
    const write = (text: string) => document.execCommand("insertText", false, text);
    write("\n");
    write("\n");
    write("x\n\n");
    for (const at of [document, document.activeElement as Element])
      at.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true }));
  });
  const box = () => page.evaluate(() => (window as any).root.querySelector("#blog-annot-text")?.value);
  expect(await box()).toBe("mine\n\nx\n\n");
  expect(await page.evaluate(() => (window as any).sent)).toEqual([]);
  await page.keyboard.type("y");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => (window as any).sent.length)).toBe(1);
  expect(await box()).toBeUndefined();
});

test("a press beside the note's controls keeps the keys, and wheel and drops, from the page", async ({ page }) => {
  await open(page);
  await openNote(page);
  await page.mouse.click(...(await center(page, "#blog-annot-card blockquote")));
  await page.keyboard.press("j");
  await page.mouse.wheel(0, 40);
  await page.evaluate(() => {
    const note = (window as any).root.querySelector("#blog-annot-text");
    for (const type of ["dragover", "drop"])
      note.dispatchEvent(new DragEvent(type, { bubbles: true, composed: true, dataTransfer: new DataTransfer() }));
  });
  await page.keyboard.press("Escape");
  expect(await page.evaluate(() => (window as any).root.querySelector("#blog-annot-text"))).toBeNull();
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => (window as any).heard)).toEqual([]);
});

// Source: the request of 2026-12-29: through the plugin too, one icon with a health dot, and Chat inside it.
test("the bar there is one icon, whose menu holds Larry's state and Chat", async ({ page }) => {
  await open(page);
  const seen = () =>
    page.evaluate(() => {
      const root = (window as any).root as ShadowRoot;
      const bar = root.querySelector("#blog-annot-pill") as HTMLElement;
      const { width, height } = bar.getBoundingClientRect();
      const shown = [...bar.querySelectorAll<HTMLElement>("#blog-annot-rest button")].filter((b) => b.offsetWidth);
      return { size: [width, height], menu: shown.map((b) => b.textContent) };
    });
  await expect.poll(seen).toEqual({ size: [48, 48], menu: [] });
  await page.mouse.click(...(await center(page, "#blog-annot-more")));
  expect(await seen()).toEqual({ size: [48, 48], menu: ["Larry: not tried yet", "Chat"] });
  await page.mouse.click(...(await center(page, "#blog-annot-chat-toggle")));
  await page.keyboard.type("hello");
  await page.keyboard.press("Enter");
  await expect.poll(() => page.evaluate(() => (window as any).sent)).toEqual(["hello"]);
  await page.mouse.click(...(await center(page, "#blog-annot-more")));
  expect((await seen()).menu).toEqual(["Larry: connected", "Close chat"]);
});
