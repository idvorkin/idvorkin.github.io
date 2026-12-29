// ABOUTME: What became of a comment (WHAT BECAME OF A NOTE in assets/js/annotate.js): open, sent, handled, won't do.
// ABOUTME: Larry closes one by its id at the Cockpit; the page folds it with his line, and Igor's Reopen or edit undoes it.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAnnotate } from "./load-annotate";

const TAILNET = "box.example-tail.ts.net";
const PAGE = "https://blog.example/foo";
const at = (minute: number) => new Date(Date.UTC(2026, 11, 23, 18, minute)).toISOString();

const api = () => (window as any).blogAnnotate;
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const kept = (key: string) => JSON.parse(localStorage.getItem(key) || "[]");
const open = () => kept("blogAnnotateBuffer");
const sent = () => kept("blogAnnotateSent");
const handled = () => kept("blogAnnotateHandled");
const count = () => $("blog-annot-more-count").textContent;
const settle = () => vi.advanceTimersByTimeAsync(0);
const fold = (label: string) =>
  [...document.querySelectorAll(".blog-annot-fold")].find((f) =>
    f.querySelector("summary")?.textContent?.startsWith(label),
  );
const press = (label: string) =>
  [...document.querySelectorAll<HTMLElement>("#blog-annot-card button")].find((b) => b.textContent === label)?.click();

// The Cockpit's half: what GET /page-comments answers.
let states: Record<string, any> = {};
let calls: { url: string; method: string; body?: any }[] = [];
let down = false;

const asks = () => calls.filter((c) => c.method === "GET" && c.url.includes("/page-comments"));
const posts = (route: string) => calls.filter((c) => c.method === "POST" && c.url.endsWith(route));

// A reload ends the page before it: its listeners and timers go.
let heard: (() => void)[] = [];
function leave() {
  const now = Date.now();
  vi.clearAllTimers(); // which also puts the clock back to the real time
  vi.setSystemTime(now);
  for (const off of heard) off();
  heard = [];
}

function boot(hostname = TAILNET, settings?: Record<string, unknown>) {
  leave();
  document.head.innerHTML = "";
  document.documentElement.className = "";
  window.location.hostname = hostname;
  window.location.pathname = "/foo";
  document.body.innerHTML =
    '<div id="blog-annot-meta" data-permalink="/foo" data-title="Foo" data-site-url="https://blog.example" ' +
    "data-aliases='[\"/old-foo\"]' hidden></div>" +
    '<div id="content-holder"><p>The quick brown fox.</p><p>The lazy dog.</p></div>';
  loadAnnotate(settings);
}
async function toFront() {
  document.dispatchEvent(new Event("visibilitychange"));
  await settle();
}
const add = (quote: string, note: string) => api().comments.add({ quote, note }).id as string;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  vi.setSystemTime(new Date(at(0)));
  localStorage.clear();
  localStorage.setItem("blogAnnotate", "1");
  states = {};
  calls = [];
  down = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({
        url,
        method: init?.method || "GET",
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      if (down) throw new TypeError("Failed to fetch");
      return new Response(JSON.stringify({ ok: true, state: "idle", states }));
    }),
  );
  for (const target of [document, window]) {
    const real = target.addEventListener;
    vi.spyOn(target, "addEventListener").mockImplementation((type: string, fn: any, opts?: any) => {
      real.call(target, type, fn, opts);
      heard.push(() => target.removeEventListener(type, fn, opts));
    });
  }
  Range.prototype.getClientRects = () =>
    [{ left: 10, right: 60, top: 100, bottom: 120, width: 50, height: 20 }] as unknown as DOMRectList;
});

afterEach(() => {
  leave();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.body.innerHTML = "";
  (window as any).blogAnnotate = undefined;
});

describe("what became of a comment", () => {
  it("folds a handled one with Larry's line when the page comes to the front, and leaves the rest", async () => {
    boot();
    const a = add("quick brown", "who?");
    const b = add("lazy dog", "why lazy?");
    vi.setSystemTime(new Date(at(5)));
    states = { [a]: { state: "handled", ts: at(4), what: "named <b>him</b>", commit: "abc1234def99" } };
    await toFront();
    expect(asks()[0].url).toBe(
      `https://${TAILNET}/page-comments?page=${encodeURIComponent(PAGE)}&alias=${encodeURIComponent("/old-foo")}`,
    );
    expect(count()).toBe("1 not sent, 1 handled");
    expect(api().comments.list()).toMatchObject([{ id: b }]);
    expect(document.querySelectorAll("#blog-annot-marks .bam")).toHaveLength(1);
    $("blog-annot-open").click();
    expect(fold("Handled")?.hasAttribute("open")).toBe(false);
    expect(fold("Handled")?.querySelector("summary")?.textContent).toBe("Handled (1)");
    expect(fold("Handled")?.textContent).toContain("✓ named <b>him</b> abc1234de");
    // it survives a reload, with the Cockpit away
    down = true;
    boot();
    await settle();
    expect(count()).toBe("1 not sent, 1 handled");
  });

  it("folds one that was sent, after a reload too, and says when Larry won't do it", async () => {
    boot();
    const a = add("quick brown", "cut");
    await api().comments.send();
    expect(posts("/blog-review")[0].body.annotations[0].id).toBe(a);
    $("blog-annot-open").click();
    expect(fold("Sent")?.textContent).toContain("cut");
    vi.setSystemTime(new Date(at(5)));
    states = { [a]: { state: "wont", ts: at(4), what: "the fox stays" } };
    boot();
    await settle();
    expect(sent()).toEqual([]);
    expect(count()).toBe("1 handled");
    $("blog-annot-open").click();
    expect(fold("Handled")?.textContent).toContain("Won't do: the fox stays");
  });

  it("reopens with a tap, tells the Cockpit which closing, and goes to Larry as a new message", async () => {
    boot();
    const a = add("quick brown", "cut");
    await api().comments.send();
    vi.setSystemTime(new Date(at(5)));
    states = { [a]: { state: "handled", ts: at(4), what: "cut" } };
    await toFront();
    $("blog-annot-open").click();
    press("Reopen");
    expect(count()).toBe("1 not sent");
    expect(fold("Handled")).toBeUndefined();
    expect(posts("/page-comments").map((c) => c.body)).toEqual([
      { page: PAGE, id: a, ts: at(4), aliases: ["/old-foo"] },
    ]);
    // the Cockpit still saying so (the POST was lost) does not fold it again
    await toFront();
    expect(open()).toHaveLength(1);
    await api().comments.send();
    const [first, second] = posts("/blog-review").map((c) => c.body);
    expect(second.annotations[0]).toMatchObject({ id: a, reopened: at(4) });
    expect(second.id).not.toBe(first.id);
    await toFront();
    expect(handled()).toEqual([]);
    // handled anew, it folds
    states = { [a]: { state: "handled", ts: at(6), what: "cut for real" } };
    await toFront();
    expect(handled()).toMatchObject([{ outcome: { what: "cut for real" } }]);
  });

  it("sends a handled one that is edited, under the same id, as a new message", async () => {
    boot();
    const a = add("quick brown", "cut");
    states = { [a]: { state: "handled", ts: at(4), what: "cut" } };
    vi.setSystemTime(new Date(at(5)));
    await toFront();
    $("blog-annot-open").click();
    press("Edit");
    ($("blog-annot-text") as HTMLTextAreaElement).value = "no, the other one";
    press("Send");
    expect(handled()).toEqual([]);
    await settle();
    expect(posts("/blog-review").map((c) => c.body.annotations)).toMatchObject([
      [{ id: a, note: "no, the other one", reopened: at(4) }],
    ]);
    // the closing it undoes does not fold it again
    await toFront();
    expect(sent()).toMatchObject([{ comment: "no, the other one" }]);
  });

  it("keeps open one edited after it was handled, before the page knew", async () => {
    boot();
    const a = add("quick brown", "cut");
    const b = add("lazy dog", "cut");
    vi.setSystemTime(new Date(at(5)));
    api().comments.edit(a, { note: "cut both" });
    vi.setSystemTime(new Date(at(6)));
    states = {
      [a]: { state: "handled", ts: at(4), what: "cut" },
      [b]: { state: "handled", ts: at(4), what: "cut" },
    };
    await toFront();
    expect(open()).toMatchObject([{ comment: "cut both" }]);
    expect(handled()).toHaveLength(1);
  });

  it("keeps the edit when Larry closes one while its box is open", async () => {
    boot();
    const a = add("quick brown", "cut");
    (document.querySelector("#blog-annot-marks .bam") as HTMLElement).click();
    [...document.querySelectorAll<HTMLElement>("#blog-annot-pop button")]
      .find((b) => b.textContent === "Edit")
      ?.click();
    ($("blog-annot-text") as HTMLTextAreaElement).value = "cut more";
    states = { [a]: { state: "handled", ts: at(4), what: "cut" } };
    await toFront();
    expect(handled()).toHaveLength(1);
    press("Send");
    await settle();
    expect(posts("/blog-review")[0].body.annotations).toMatchObject([{ id: a, note: "cut more" }]);
  });

  it("follows Larry when he reopens one or words it anew", async () => {
    boot();
    const a = add("quick brown", "cut");
    const b = add("lazy dog", "cut");
    states = {
      [a]: { state: "handled", ts: at(4), what: "cut" },
      [b]: { state: "handled", ts: at(4), what: "cut" },
    };
    await toFront();
    states = { [a]: { state: "open", ts: at(5) }, [b]: { state: "wont", ts: at(5), what: "put back" } };
    await toFront();
    expect(api().comments.list()).toMatchObject([{ id: a }]);
    expect(handled()).toMatchObject([{ outcome: { state: "wont", what: "put back" } }]);
  });

  it("redraws an open Review card, and does not send Larry a waiting note he has closed", async () => {
    down = true;
    boot();
    api().offer({ quote: "quick brown" }, 5, 5);
    $("blog-annot-btn").click();
    ($("blog-annot-text") as HTMLTextAreaElement).value = "to the chat";
    press("Send");
    await settle();
    expect(open()).toMatchObject([{ toChat: true }]);
    const a = api().comments.list()[0].id;
    $("blog-annot-open").click();
    calls = [];
    down = false;
    states = { [a]: { state: "handled", ts: at(4), what: "read it off the page" } };
    await vi.advanceTimersByTimeAsync(60_000);
    expect(posts("/blog-review")).toEqual([]);
    expect(fold("Handled")).toBeDefined();
  });

  it("loses no note when the storage is full", async () => {
    boot();
    const a = add("quick brown", "cut");
    states = { [a]: { state: "handled", ts: at(4), what: "cut" } };
    const set = localStorage.setItem.bind(localStorage);
    const full = vi.spyOn(localStorage, "setItem").mockImplementation((k, v) => {
      if (k === "blogAnnotateHandled") throw new Error("QuotaExceededError");
      set(k, v);
    });
    await toFront();
    expect(new Date(open()[0].ts).toISOString()).toBe(at(0));
    full.mockRestore();
    expect(open()).toHaveLength(1);
    expect(handled()).toEqual([]);
  });
});

describe("when there is nothing to ask", () => {
  it("asks nothing without a note on this page, or for a visitor with no Cockpit", async () => {
    boot();
    await toFront();
    expect(asks()).toEqual([]);
    localStorage.setItem("blogAnnotateToggleSeen", "1");
    boot("blog.example");
    add("quick brown", "hello");
    await toFront();
    expect(calls.filter((c) => !c.url.includes("/larry/status"))).toEqual([]);
    expect($("blog-annot-count").textContent).toBe("Review (1)");
  });

  it("works as before with the Cockpit out of reach", async () => {
    down = true;
    boot();
    add("quick brown", "hello");
    await toFront();
    window.dispatchEvent(new Event("focus"));
    await settle();
    expect(asks()).toHaveLength(2);
    expect(count()).toBe("1 not sent");
  });

  it("leaves a page with its own thread alone", async () => {
    const send = vi.fn(async () => ({}));
    boot(TAILNET, { thread: { send, read: async () => ({ messages: [] }) } });
    add("quick brown", "hello");
    await api().comments.send();
    await toFront();
    expect(calls).toEqual([]);
    expect(localStorage.getItem("blogAnnotateSent")).toBeNull();
  });
});

it("gives an exported note its id, and keeps it as sent once uploaded", async () => {
  localStorage.setItem("blogAnnotateToken", "t");
  boot();
  const a = add("quick brown", "cut");
  $("blog-annot-open").click();
  press("Upload to gist");
  await settle();
  const gist = calls.find((c) => c.url === "https://api.github.com/gists");
  expect(JSON.parse(gist?.body.files["review.json"].content).annotations).toMatchObject([{ id: a, comment: "cut" }]);
  expect(open()).toEqual([]);
  expect(sent()).toHaveLength(1);
});
