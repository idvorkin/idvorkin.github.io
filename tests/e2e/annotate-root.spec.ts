// ABOUTME: The comment tool in a closed shadow root, on a page with a strict policy that tries to read and hear it:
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
    document.documentElement.appendChild(host);
    w.annotateRoot = w.root = host.attachShadow({ mode: "closed" });
    w.annotateTransport = {
      send: async (m: { id: string }) => ({ ok: true, messages: [{ id: m.id }] }),
      read: async () => ({ ok: true, messages: [{ id: "l1", who: "larry", text: "the private answer" }] }),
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

test("the page can't read an answer through a selection", async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async () => {
    const w = window as any;
    await w.blogAnnotate.chat.open();
    w.root.querySelector("#blog-annot-chat-text").value = "hello";
    await w.blogAnnotate.chat.send();
    await w.blogAnnotate.chat.poll();
    const s = getSelection() as any;
    s.collapse(document.documentElement, document.documentElement.childNodes.length);
    s.modify("extend", "backward", "documentboundary");
    return { shown: w.root.querySelector("#blog-annot-chat-log").textContent, read: String(s) };
  });
  expect(got.shown).toContain("the private answer");
  expect(got.read).not.toContain("the private answer");
});

test("a press beside the note's controls keeps the keys, and wheel and drops, from the page", async ({ page }) => {
  await open(page);
  await page.locator("main p").dblclick({ position: { x: 60, y: 8 } });
  await expect
    .poll(() => page.evaluate(() => (window as any).root.querySelector("#blog-annot-btn").style.display))
    .toBe("block");
  await page.mouse.click(...(await center(page, "#blog-annot-btn")));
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
