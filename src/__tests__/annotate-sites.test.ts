// ABOUTME: The comment tool on the sites that are not the blog, by their settings (SETTINGS in assets/js/annotate.js):
// ABOUTME: an explainer names its repo from its address; a page with its own thread reads no stored secret and calls no route.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAnnotate } from "./load-annotate";

const api = () => (window as any).blogAnnotate;
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const buffer = () => JSON.parse(localStorage.getItem("blogAnnotateBuffer") || "[]");
const settle = () => vi.advanceTimersByTimeAsync(0);

let fetched: { url: string; body?: any }[] = [];
let readKeys: string[] = [];

function boot(hostname: string, pathname: string, body: string, settings?: Record<string, unknown>) {
  window.location.hostname = hostname;
  window.location.port = "";
  window.location.pathname = pathname;
  (window.location as any).search = "";
  document.title = "The page";
  document.body.innerHTML = body;
  loadAnnotate(settings);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  localStorage.clear();
  document.documentElement.className = "";
  fetched = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      fetched.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : undefined });
      return new Response(JSON.stringify({ ok: true, state: "idle", messages: [], receipts: {} }));
    }),
  );
  Range.prototype.getClientRects = () =>
    [{ left: 10, right: 60, top: 100, bottom: 120, width: 50, height: 20 }] as unknown as DOMRectList;
  Element.prototype.getClientRects = Range.prototype.getClientRects;
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  (window as any).blogAnnotate = undefined;
  (window as any).blogAnnotateSettings = undefined;
});

describe("an explainer page", () => {
  const HOST = "maps.github.io";
  const PAGE = "<main><p>Alignment is a spine of questions.</p></main>";

  it("finds its repo and file from the address, or from the repo setting on the host root", () => {
    boot(HOST, "/evals-map/", PAGE);
    const src = api().pageSource;
    expect(src(HOST, "/evals-map/")).toEqual({ repo: "maps/evals-map", path: "index.html" });
    expect(src(HOST, "/evals-map/units/one")).toEqual({ repo: "maps/evals-map", path: "units/one.html" });
    expect(src(HOST, "/kinds.html", "maps/maps.github.io")).toEqual({
      repo: "maps/maps.github.io",
      path: "kinds.html",
    });
    expect(src(HOST, "/")).toEqual({ repo: "", path: "" });
    expect(src("idvork.in", "/foo")).toEqual({ repo: "", path: "" });
  });

  it("puts the site's own buttons, the source link on its branch and the toggle in the floating bar", () => {
    const run = vi.fn();
    boot(HOST, "/evals-map/one.html", PAGE, {
      branch: "site",
      buttons: [{ id: "blog-annot-find", label: "Search", text: "🔍", run }],
    });
    expect([...$("blog-annot-bar").children].map((c) => c.id)).toEqual([
      "blog-annot-find",
      "blog-annot-src",
      "blog-annot-toggle",
    ]);
    expect(($("blog-annot-src") as HTMLAnchorElement).href).toBe(
      "https://github.com/maps/evals-map/blob/site/one.html",
    );
    $("blog-annot-find").click();
    expect(run).toHaveBeenCalledOnce();
    expect(fetched).toEqual([]);
  });

  it("names its repo, file and branch in a review, and asks GitHub for no pull requests", async () => {
    localStorage.setItem("blogAnnotate", "1");
    localStorage.setItem("blogLarryCockpit", "https://box.example.ts.net");
    boot(HOST, "/evals-map/one.html", PAGE, { branch: "site" });
    expect(api().comments.add({ quote: "a spine", note: "which one?" })).toMatchObject({ ok: true });
    expect(await api().comments.send()).toEqual({ ok: true, count: 1 });
    const post = fetched.find((f) => f.url.endsWith("/blog-review"));
    expect(post?.body).toMatchObject({
      page_url: expect.stringMatching(/\/evals-map\/one\.html$/),
      source_repo: "maps/evals-map",
      source_path: "one.html",
      branch: "site",
      title: "The page",
    });
    expect(fetched.some((f) => f.url.includes("github.com"))).toBe(false);
  });
});

describe("chat days", () => {
  it("draws one line above the first message of each earlier day", async () => {
    vi.setSystemTime(new Date("2026-12-23T12:00:00"));
    localStorage.setItem("blogAnnotate", "1");
    const at = (ts: string, id: string) => ({ id, ts, who: "larry", text: id });
    boot("box.example.ts.net", "/foo", "<main>x</main>");
    vi.mocked(fetch).mockImplementation(
      async () =>
        new Response(
          JSON.stringify({
            messages: [
              at("2026-12-20T09:00:00", "a"),
              at("2026-12-20T10:00:00", "b"),
              at("2026-12-22T23:00:00", "c"),
              at("2026-12-23T01:00:00", "d"),
            ],
          }),
        ),
    );
    await api().chat.open();
    expect([...$("blog-annot-chat-log").children].map((c) => c.textContent)).toEqual([
      "3 days ago",
      "a",
      "b",
      "1 day ago",
      "c",
      "d",
    ]);
  });
});

describe("a page with its own thread", () => {
  const BODY =
    '<main><ul><li id="stop" data-comment="stop" data-quote="Stop 1: 9:00"><input value="Hotel"></li>' +
    '<li id="line" data-comment="script">9:52 left <b>Belvilla</b></li></ul><p>A free line.</p>' +
    '<div id="ask"><p>Ask Larry box</p></div></main><div id="map" data-comment-area="map">tiles</div>';
  let day = "1";
  let send: ReturnType<typeof vi.fn>;
  const onBox = vi.fn();

  function bootThread(more: Record<string, unknown> = {}) {
    boot("box.example.ts.net", "/trips/ny", BODY, {
      page: () => ({ permalink: `/trips/ny?day=${day}`, title: "NY" }),
      targets: "[data-comment]",
      skip: "#ask",
      onBox,
      thread: { send, read: async () => ({ messages: [{ id: "m1", ts: "t", who: "larry", text: "hi" }] }) },
      ...more,
    });
  }
  const tap = (id: string) => {
    vi.advanceTimersByTime(1000);
    $(id).dispatchEvent(new MouseEvent("click", { bubbles: true }));
  };
  const bubbleShown = () => $("blog-annot-btn").style.display === "block";
  const saveNote = async (text: string) => {
    $("blog-annot-btn").click();
    ($("blog-annot-text") as HTMLTextAreaElement).value = text;
    $("blog-annot-save").click();
    await settle();
  };

  beforeEach(() => {
    day = "1";
    send = vi.fn(async () => ({}));
    onBox.mockReset();
    readKeys = [];
    // what an earlier life of this origin might hold
    localStorage.setItem("blogAnnotateToken", "secret");
    localStorage.setItem("blogLarryCockpit", "https://evil.example.ts.net");
    const get = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, k: string) {
      readKeys.push(k);
      return get.call(this, k);
    });
  });

  it("is on from the start, with no toggle, no pill, no request and no secret read", async () => {
    bootThread();
    expect(api().enabled()).toBe(true);
    expect(api().settingsVersion).toBe(1);
    for (const id of [
      "blog-annot-toggle",
      "blog-annot-chat",
      "blog-annot-check",
      "blog-annot-talk",
      "blog-annot-connect",
    ])
      expect($(id)).toBeNull();
    expect($("blog-annot-pill").hidden).toBe(true);
    tap("line");
    await saveNote("it was 10:10");
    await vi.advanceTimersByTimeAsync(120000);
    $("blog-annot-open").click();
    expect($("blog-annot-gist")).toBeNull();
    expect(fetched).toEqual([]);
    expect(readKeys).not.toContain("blogAnnotateToken");
    expect(readKeys).not.toContain("blogLarryCockpit");
    expect(readKeys).not.toContain("blogAnnotateOwner");
  });

  it("offers a tapped element whole, by kind and quote, and leaves its own controls alone", async () => {
    bootThread();
    tap("stop");
    expect(bubbleShown()).toBe(true);
    await saveNote("wrong hotel");
    expect(onBox).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][0]).toEqual({
      id: expect.stringMatching(/^blog-[0-9a-f]{8}$/),
      kind: "stop",
      quote: "Stop 1: 9:00",
      intent: "note",
      note: "wrong hotel",
      permalink: "/trips/ny?day=1",
    });
    expect(buffer()).toEqual([]);
    expect($("blog-annot-send").textContent).toBe("Sent to chat ✓");
    expect($("blog-annot-pill").hidden).toBe(false);
    await vi.advanceTimersByTimeAsync(2500);
    expect($("blog-annot-pill").hidden).toBe(true);

    vi.advanceTimersByTime(1000);
    ($("stop").firstChild as HTMLElement).dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(bubbleShown()).toBe(false);
  });

  it("takes a point on the map through offer(), marked on the map's own area", async () => {
    bootThread();
    api().offer({ kind: "map", quote: "Map at 1, 2" }, 5, 5);
    expect(bubbleShown()).toBe(true);
    await saveNote("here");
    expect(send.mock.calls[0][0]).toMatchObject({ kind: "map", quote: "Map at 1, 2" });
    const mark = document.querySelector("#blog-annot-marks .bam");
    expect(mark?.getAttribute("aria-label")).toBe("Sent comment on: Map at 1, 2");
  });

  it("keeps a note that would not go, says why, and retries it with the same id", async () => {
    send = vi.fn(async () => {
      throw new Error("the day is still loading");
    });
    bootThread();
    tap("line");
    await saveNote("again");
    expect(buffer()).toHaveLength(1);
    expect($("blog-annot-send").textContent).toBe("Chat unreachable: saved to Review");
    expect($("blog-annot-send").title).toContain("still loading");
    expect($("blog-annot-pill").hidden).toBe(false);
    send.mockImplementation(async () => ({}));
    await vi.advanceTimersByTimeAsync(60000);
    expect(buffer()).toEqual([]);
    expect(send.mock.calls[1][0].id).toBe(send.mock.calls[0][0].id);
  });

  it("answers the page API: this day's notes, one send each, the thread's messages", async () => {
    bootThread();
    const c = api().comments;
    expect(c.add({ quote: "Ask Larry box", note: "x" }).error).toMatch(/not on the page/);
    expect(c.add({ quote: "A free line.", note: "one" }).ok).toBe(true);
    expect(c.add({ quote: "9:52 left Belvilla", note: "two" }).ok).toBe(true);
    expect(send).not.toHaveBeenCalled();
    expect(c.list().map((n: any) => n.note)).toEqual(["one", "two"]);
    day = "2";
    expect(c.list()).toEqual([]);
    day = "1";
    expect(await c.send()).toEqual({ ok: true, count: 2 });
    expect(send.mock.calls.map((a: any) => [a[0].note, a[0].permalink])).toEqual([
      ["one", "/trips/ny?day=1"],
      ["two", "/trips/ny?day=1"],
    ]);
    expect(await c.chat()).toEqual({ messages: [{ author: "larry", time: "t", text: "hi" }] });
    expect(fetched).toEqual([]);
  });

  it("does not take a pasted blank line for Enter-Enter", () => {
    bootThread();
    tap("line");
    $("blog-annot-btn").click();
    const ta = $("blog-annot-text") as HTMLTextAreaElement;
    ta.value = "pasted\n\n";
    ta.dispatchEvent(new InputEvent("input", { inputType: "insertFromPaste" }));
    expect(send).not.toHaveBeenCalled();
    expect(ta.isConnected).toBe(true);
  });
});
