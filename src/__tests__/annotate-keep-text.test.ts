// ABOUTME: What was typed in the comment tool (assets/js/annotate.js) is kept until it lands, and lands once:
// ABOUTME: the ids of a retry, what leaves the list after an upload, a page that changes in place, dictation, Talk.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAnnotate } from "./load-annotate";

const COCKPIT = "https://box.example-tail.ts.net";
const api = () => (window as any).blogAnnotate;
const $ = (id: string) => document.getElementById(id) as HTMLTextAreaElement;
const buffer = () => JSON.parse(localStorage.getItem("blogAnnotateBuffer") || "[]");
const settle = () => vi.advanceTimersByTimeAsync(0);

let up = true;
let posts: { url: string; body: any }[] = [];
let gist: () => Promise<unknown> = async () => ({ html_url: "https://gist.example/1" });
let at = "/one";

function boot(settings: Record<string, unknown> = {}) {
  document.head.innerHTML = "";
  document.body.innerHTML = "<main><p>The quick brown fox.</p><p>Another line here.</p></main>";
  loadAnnotate({ page: () => ({ permalink: at, title: at }), ...settings });
}
const type = (id: string, text: string) => {
  $(id).value = text;
  $(id).dispatchEvent(new Event("input", { bubbles: true }));
};
function openBox(n = 0) {
  const range = document.createRange();
  range.selectNodeContents(document.querySelectorAll("main p")[n]);
  const sel = window.getSelection() as Selection;
  sel.removeAllRanges();
  sel.addRange(range);
  document.dispatchEvent(new MouseEvent("mouseup"));
  vi.advanceTimersByTime(400);
  $("blog-annot-btn").click();
}
const reviews = () => posts.filter((p) => p.url.endsWith("/blog-review")).map((p) => p.body);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  localStorage.clear();
  localStorage.setItem("blogAnnotate", "1");
  localStorage.setItem("blogLarryCockpit", COCKPIT);
  document.documentElement.className = "";
  window.location.hostname = "idvork.in";
  window.location.port = "";
  window.location.pathname = "/one";
  up = true;
  at = "/one";
  posts = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "POST") posts.push({ url, body: JSON.parse(String(init.body)) });
      if (url.startsWith("https://api.github.com/gists")) return new Response(JSON.stringify(await gist()));
      if (!up) throw new TypeError("Failed to fetch");
      return new Response(JSON.stringify({ ok: true, state: "idle", messages: [], receipts: {} }));
    }),
  );
  Range.prototype.getClientRects = () =>
    [{ left: 10, right: 60, top: 100, bottom: 120, width: 50, height: 20 }] as unknown as DOMRectList;
  Element.prototype.getClientRects = Range.prototype.getClientRects;
});

afterEach(() => {
  api()?.set(false);
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  (window as any).blogAnnotate = undefined;
  (window as any).blogAnnotateSettings = undefined;
  (window as any).TextBox = undefined;
  window.location.hostname = "localhost";
  window.location.pathname = "/";
});

describe("a note's retry", () => {
  it("goes under its first id even when another note has joined it, after a reload too", async () => {
    boot();
    up = false;
    openBox();
    type("blog-annot-text", "first");
    $("blog-annot-send-one").click();
    await settle();
    openBox(1);
    type("blog-annot-text", "second");
    $("blog-annot-send-one").click();
    await settle();
    boot();
    up = true;
    posts = [];
    await api().flushToCockpit();
    expect(reviews().map((r) => r.annotations.map((a: any) => a.note))).toEqual([["first"], ["second"]]);
    expect(buffer()).toEqual([]);
  });

  it("goes under a new id once the note is edited", async () => {
    boot();
    up = false;
    openBox();
    type("blog-annot-text", "first");
    $("blog-annot-send-one").click();
    await settle();
    const [{ id }] = api().comments.list();
    api().comments.edit(id, { note: "better" });
    up = true;
    await api().flushToCockpit();
    const ids = reviews().map((r) => r.id);
    expect(ids).toHaveLength(2);
    expect(ids[1]).not.toBe(ids[0]);
  });
});

it("an upload takes only the notes it carried, as they were", async () => {
  localStorage.removeItem("blogLarryCockpit");
  localStorage.setItem("blogAnnotateToken", "t");
  boot();
  const a = api().comments.add({ quote: "quick brown", note: "one" });
  api().comments.add({ quote: "fox", note: "two" });
  let land = (_: unknown) => {};
  gist = () =>
    new Promise((ok) => {
      land = ok;
    });
  $("blog-annot-open").click();
  $("blog-annot-gist").click();
  await settle();
  vi.advanceTimersByTime(10);
  api().comments.add({ quote: "Another line", note: "three" });
  api().comments.edit(a.id, { note: "one, better" });
  land({ html_url: "https://gist.example/1" });
  await settle();
  expect(buffer().map((n: any) => n.comment)).toEqual(["one, better", "three"]);
});

it("an unfinished edit is kept beside the saved note, and Send sends it under the note's id", async () => {
  boot();
  up = false;
  const { id } = api().comments.add({ quote: "quick brown", note: "cut" });
  const edit = () => {
    api().comments.show(id);
    [...document.querySelectorAll<HTMLElement>("#blog-annot-pop button")]
      .find((b) => b.textContent === "Edit")
      ?.click();
  };
  edit();
  type("blog-annot-text", "cut both");
  $("blog-annot-cancel").click();
  expect(api().comments.list()).toMatchObject([{ note: "cut" }]);
  edit();
  expect($("blog-annot-text").value).toBe("cut both");
  $("blog-annot-send-one").click();
  await settle();
  expect(reviews()[0].annotations).toMatchObject([{ id, note: "cut both" }]);
  expect(api().comments.list()).toMatchObject([{ id, note: "cut both" }]);
  edit();
  expect($("blog-annot-text").value).toBe("cut both");
  type("blog-annot-text", "cut");
  type("blog-annot-text", "cut both");
  $("blog-annot-cancel").click();
  expect(Object.keys(localStorage).filter((k) => k.startsWith("blogAnnotateDraft:"))).toEqual([]);
});

it("a failed Send does not take over a box being written in", async () => {
  boot({ gist: false });
  api().comments.add({ quote: "Another line", note: "waits" });
  up = false;
  const sent = api().sendToLarry();
  openBox();
  type("blog-annot-text", "in the middle of");
  await sent;
  expect($("blog-annot-text").value).toBe("in the middle of");
  expect($("blog-annot-report").textContent).toContain("Not sent");
});

it("Send pressed while dictating waits for the last words", async () => {
  let go: (() => void) | null = null;
  let on = true;
  const box = {
    holdSend: vi.fn((_f: unknown, send: () => void) => {
      if (!on) return false;
      go = send;
      return true;
    }),
    dictating: () => (on ? {} : null),
    stop: vi.fn(),
  };
  (window as any).TextBox = box;
  boot();
  openBox();
  type("blog-annot-text", "the last");
  $("blog-annot-send-one").click();
  expect(buffer()).toEqual([]);
  type("blog-annot-text", "the last words");
  on = false;
  (go as unknown as () => void)();
  await settle();
  expect(reviews()[0].annotations[0].note).toBe("the last words");
  on = true;
  openBox(1);
  $("blog-annot-cancel").click();
  expect(box.stop).toHaveBeenCalledTimes(1);
});

describe("the chat on a page that changes in place", () => {
  it("sends what was typed to the page it was typed on, and Edit brings a message back under its id", async () => {
    boot();
    await api().chat.open();
    type("blog-annot-chat-text", "about one");
    at = "/two";
    await api().chat.send();
    expect(posts.at(-1)?.body).toMatchObject({ text: "about one", page_url: expect.stringMatching(/\/one$/) });

    up = false;
    await api().chat.open();
    type("blog-annot-chat-text", "about two");
    await api().chat.send();
    const id = posts.at(-1)?.body.id;
    [...document.querySelectorAll<HTMLElement>("#blog-annot-chat .bac-msg button")]
      .find((b) => b.textContent === "Edit")
      ?.click();
    expect($("blog-annot-chat-text").value).toBe("about two");
    boot(); // a reload
    await api().chat.open();
    up = true;
    await api().chat.send();
    expect(posts.at(-1)?.body.id).toBe(id);
    expect(Object.keys(localStorage).filter((k) => /Draft:|Unsent:/.test(k))).toEqual([]);
  });

  it("a send that never answers is marked after the timeout, on the Cockpit's own host too", async () => {
    window.location.hostname = "box.example-tail.ts.net";
    boot();
    await api().chat.open();
    const signals: (AbortSignal | undefined)[] = [];
    vi.mocked(fetch).mockImplementation(async (_u: any, init?: RequestInit) => {
      signals.push(init?.signal || undefined);
      throw new DOMException("late", "TimeoutError");
    });
    type("blog-annot-chat-text", "slow");
    await api().chat.send();
    expect(signals[0]).toBeInstanceOf(AbortSignal);
    expect(document.querySelector('.bac-msg[data-state="unsent"]')?.textContent).toContain("slow");
  });
});

it("the words of a Talk lost with the page come back in the chat box", async () => {
  localStorage.setItem(`blogAnnotateDraft:talk|${window.location.origin}/one`, JSON.stringify({ text: "what I said" }));
  boot();
  await api().chat.open();
  expect($("blog-annot-chat-text").value).toContain("what I said");
});
