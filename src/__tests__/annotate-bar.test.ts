// ABOUTME: The comment bar's More menu, names and badge (assets/js/annotate.js, THE BAR).
// ABOUTME: Its sizes and which button is filled need a real browser: tests/e2e/annotate-bar.spec.ts.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAnnotate } from "./load-annotate";

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const more = () => $("blog-annot-more");
const isOpen = () => more().getAttribute("aria-expanded") === "true";
const press = (el: Element, type: string) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, detail: 1 }));
const note = (n: number) => ({ permalink: "/foo", quote: `quote ${n}`, comment: "shorter", ts: `t${n}` });

let state: string;

function boot(notes: unknown[] = []) {
  localStorage.setItem("blogAnnotate", "1");
  localStorage.setItem("blogAnnotateBuffer", JSON.stringify(notes));
  document.body.innerHTML = "<article><p>Water the cactus.</p></article>";
  loadAnnotate();
}

describe("the bar", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    localStorage.clear();
    window.location.hostname = "localhost";
    state = "idle";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ state }), { status: 200 })),
    );
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
    (window as any).blogAnnotate = undefined;
    document.head.innerHTML = "";
    document.body.innerHTML = "";
  });

  it("opens More, and closes it on More, a choice, a press elsewhere and Escape", () => {
    boot();
    expect(isOpen()).toBe(false);
    more().click();
    expect(isOpen()).toBe(true);
    more().click();
    expect(isOpen()).toBe(false);

    more().click();
    $("blog-annot-open").click();
    expect(isOpen()).toBe(false);
    expect($("blog-annot-list")).not.toBeNull();

    more().click();
    press(document.querySelector("article p") as Element, "pointerdown");
    expect(isOpen()).toBe(false);

    more().click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(more());
  });

  it("names every icon for a screen reader and in a title", () => {
    boot();
    const icons = [...document.querySelectorAll("#blog-annot-pill .ba-ico, #blog-annot-talkbox .ba-ico")];
    expect(icons).toHaveLength(6);
    for (const b of icons) {
      expect(b.getAttribute("aria-label")).toBeTruthy();
      expect(b.getAttribute("title")).toBeTruthy();
      expect(b.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("counts the comments to send on More and on Send, and shows no zero", () => {
    boot();
    expect($("blog-annot-badge").hidden).toBe(true);
    document.head.innerHTML = "";
    boot([note(1), note(2)]);
    expect($("blog-annot-badge").hidden).toBe(false);
    expect($("blog-annot-badge").textContent).toBe("2");
    expect(more().getAttribute("aria-label")).toBe("More, 2 comments not sent");
    expect($("blog-annot-send").textContent).toBe("Send 2 comments");
  });

  it("says on More that Larry is out of reach, and in words inside", async () => {
    boot();
    state = "down";
    await (window as any).blogAnnotate.refreshLarry();
    expect($("blog-annot-badge").textContent).toBe("!");
    expect(more().getAttribute("aria-label")).toBe("More, can't reach Larry");
    expect($("blog-annot-larry-says").textContent).toBe("Larry: down");
    state = "idle";
    await (window as any).blogAnnotate.refreshLarry();
    expect($("blog-annot-badge").hidden).toBe(true);
  });

  it("holding an icon shows its name and does not press it", () => {
    boot();
    const chat = $("blog-annot-chat-toggle");
    press(chat, "pointerdown");
    vi.advanceTimersByTime(600);
    expect(chat.classList.contains("ba-named")).toBe(true);
    press(chat, "pointerup");
    press(chat, "click");
    expect(chat.classList.contains("ba-named")).toBe(false);
    expect($("blog-annot-chat").hidden).toBe(true);

    press(chat, "pointerdown");
    press(chat, "pointerup");
    press(chat, "click");
    expect($("blog-annot-chat").hidden).toBe(false);
  });
});
