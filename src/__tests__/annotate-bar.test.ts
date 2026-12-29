// ABOUTME: What the comment bar holds with Larry connected and without (assets/js/annotate.js, THE BAR).
// ABOUTME: Its sizes and places need a real browser: tests/e2e/annotate-bar.spec.ts.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAnnotate } from "./load-annotate";

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const more = () => $("blog-annot-more");
const isOpen = () => more().getAttribute("aria-expanded") === "true";
const press = (el: Element, type: string) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, detail: 1 }));
const note = (n: number) => ({ id: `n${n}`, permalink: "/foo", quote: `quote ${n}`, comment: "shorter", ts: `t${n}` });
const refresh = () => (window as any).blogAnnotate.refreshLarry();
// the bar's buttons as a reader finds them, in the order Tab takes them
const buttons = () =>
  [...document.querySelectorAll<HTMLElement>("#blog-annot-pill button")]
    .filter((b) => !b.closest("[hidden]"))
    .map((b) => b.id.replace("blog-annot-", ""));
// each piece of text in one of them
const row = (id: string) =>
  [...$(id).querySelectorAll("*")]
    .flatMap((e) => [...e.childNodes])
    .filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent)
    .map((n) => n.textContent);

let answer: () => Response;
let calls: string[];

function boot(notes: unknown[] = []) {
  document.head.innerHTML = "";
  localStorage.setItem("blogAnnotate", "1");
  localStorage.setItem("blogAnnotateBuffer", JSON.stringify(notes));
  document.body.innerHTML = "<article><p>Water the cactus.</p></article>";
  loadAnnotate();
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  localStorage.clear();
  window.location.pathname = "/foo";
  answer = () => Response.json({ ok: true, state: "idle" });
  calls = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      calls.push(url);
      return answer();
    }),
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
  window.location.hostname = "localhost";
  window.location.pathname = "/";
});

const everyIconIsNamed = (n: number) => {
  const icons = [...document.querySelectorAll("#blog-annot-pill .ba-ico, #blog-annot-talkbox .ba-ico")];
  expect(icons).toHaveLength(n);
  for (const b of icons) {
    expect(b.getAttribute("aria-label")).toBeTruthy();
    expect(b.getAttribute("title")).toBeTruthy();
    expect(b.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  }
};

// Source: the request of 2026-12-29 that, with Larry connected, Review, Read comments, Check connection and Send
// leave the bar, the connection be a health dot, and Chat and Talk one icon.
describe("the bar with Larry connected", () => {
  beforeEach(() => {
    window.location.hostname = "localhost";
  });

  it("is one icon, over a menu of Larry's state and Chat", async () => {
    boot();
    await refresh();
    expect(buttons()).toEqual(["more", "check", "chat-toggle"]);
    expect(row("blog-annot-check")).toEqual(["Larry: idle, ready"]);
    expect($("blog-annot-pill").textContent).not.toMatch(/Review|Read comments|Check connection|Send/);
    everyIconIsNamed(5);
    expect(more().getAttribute("aria-label")).toBe("Chat, Larry: idle, ready");
    expect($("blog-annot-badge").hidden).toBe(true);
  });

  it("opens the menu, and closes it on the icon, a choice, a press elsewhere and Escape", () => {
    boot();
    expect(isOpen()).toBe(false);
    more().click();
    expect(isOpen()).toBe(true);
    more().click();
    expect(isOpen()).toBe(false);

    more().click();
    $("blog-annot-chat-toggle").click();
    expect(isOpen()).toBe(false);
    expect($("blog-annot-chat").hidden).toBe(false);
    expect(row("blog-annot-chat-toggle")).toEqual(["Close chat"]);

    more().click();
    press(document.querySelector("article p") as Element, "pointerdown");
    expect(isOpen()).toBe(false);

    more().click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(more());
  });

  it("says what is wrong when Larry can't be reached, and offers the check only then", async () => {
    boot();
    answer = () => Response.json({ state: "down", why: "no agent pane" });
    await refresh();
    expect($("blog-annot-larry-dot").dataset.state).toBe("down");
    expect(more().getAttribute("aria-label")).toBe("Chat, Larry: down (no agent pane)");
    expect(row("blog-annot-check")).toEqual(["Larry: down (no agent pane)", "Check connection"]);
    more().click();
    $("blog-annot-check").click();
    expect($("blog-annot-check-list")).not.toBeNull();

    answer = () => Response.json({ ok: true, state: "idle" });
    await refresh();
    expect($("blog-annot-larry-dot").dataset.state).toBe("idle");
    expect(row("blog-annot-check")).toEqual(["Larry: idle, ready"]);
  });

  it("holds comments not sent, counts them on the icon, and sends them from their list", async () => {
    boot([note(1), note(2)]);
    await refresh();
    expect($("blog-annot-badge").textContent).toBe("2");
    expect(more().getAttribute("aria-label")).toBe("Chat, 2 comments not sent, Larry: idle, ready");
    expect(row("blog-annot-open")).toEqual(["Comments", "2 not sent"]);
    $("blog-annot-open").click();
    expect($("blog-annot-list").textContent).toContain("quote 2");
    expect($("blog-annot-send-all").textContent).toBe("Send 2 comments");
    $("blog-annot-send-all").click();
    expect($("blog-annot-report").textContent).toBe("Sending…");
    await vi.advanceTimersByTimeAsync(0);
    expect(calls.filter((u) => u.endsWith("/blog-review"))).toHaveLength(1);
    expect($("blog-annot-report").textContent).toBe("Sent ✓");
    expect(localStorage.getItem("blogAnnotateBuffer")).toBe("[]");
    expect($("blog-annot-badge").hidden).toBe(true);
    expect(buttons()).not.toContain("open");
  });

  it("counts a chat message that did not go, too", async () => {
    boot([note(1)]);
    await (window as any).blogAnnotate.chat.open();
    ($("blog-annot-chat-text") as HTMLTextAreaElement).value = "are you there?";
    answer = () => Response.json({ ok: false }, { status: 502 });
    await (window as any).blogAnnotate.chat.send();
    expect($("blog-annot-badge").textContent).toBe("2");
    expect(more().getAttribute("aria-label")).toContain("1 comment not sent, 1 message not sent");
  });

  it("folds on the open page once the address is typed", async () => {
    window.location.hostname = "idvork.in";
    vi.stubGlobal("prompt", () => "https://box.example-tail.ts.net");
    boot([note(1)]);
    expect(buttons()).toContain("send");
    await (window as any).blogAnnotate.sendToLarry();
    expect(buttons()).toEqual(["more", "check", "chat-toggle"]);
    expect($("blog-annot-larry-dot").dataset.state).toBe("idle");
    expect($("blog-annot-report").textContent).toBe("Sent ✓");
  });
});

// Source: the same request: a visitor without a connection sees no more than before it.
describe("the bar without a connection", () => {
  beforeEach(() => {
    window.location.hostname = "idvork.in";
    localStorage.setItem("blogAnnotateToggleSeen", "1"); // a visitor, not the owner
  });

  it("keeps its buttons, with words, and has no health dot", () => {
    boot();
    expect($("blog-annot-count").textContent).toBe("Review (0)");
    expect(buttons()).toEqual(["send", "open", "check", "connect", "more", "chat-toggle"]);
    expect(["send", "open", "check", "connect", "chat-toggle"].map((b) => $(`blog-annot-${b}`).textContent)).toEqual([
      "Send to Larry",
      "Read comments",
      "Check connection",
      "Connect to Larry",
      "Chat",
    ]);
    expect(document.querySelector(".ba-health")).toBeNull();
    everyIconIsNamed(7);
  });

  it("counts the comments to send on More and on Send, and shows no zero", () => {
    boot();
    expect($("blog-annot-badge").hidden).toBe(true);
    boot([note(1), note(2)]);
    expect($("blog-annot-badge").hidden).toBe(false);
    expect($("blog-annot-badge").textContent).toBe("2");
    expect(more().getAttribute("aria-label")).toBe("More, 2 comments not sent");
    expect($("blog-annot-send").textContent).toBe("Send 2 comments");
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
