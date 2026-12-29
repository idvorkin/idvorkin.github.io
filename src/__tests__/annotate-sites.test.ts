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
  const sendNote = async (text: string) => {
    $("blog-annot-btn").click();
    ($("blog-annot-text") as HTMLTextAreaElement).value = text;
    $("blog-annot-send-one").click();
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
    await sendNote("it was 10:10");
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
    await sendNote("wrong hotel");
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
    await sendNote("here");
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
    await sendNote("again");
    expect(buffer()).toHaveLength(1);
    expect($("blog-annot-send").textContent).toBe("Not sent (the day is still loading): saved in your comments");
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

describe("a page that changes in place, with the Cockpit's chat", () => {
  const HOST = "box.example.ts.net";
  // happy-dom drops an observer's callback at a garbage collection, so the test tells the page's observers itself
  let observers: (() => void)[] = [];
  let at = "/one";
  let answer: (url: string) => unknown = () => ({});

  function bootInPlace(more: Record<string, unknown> = {}) {
    localStorage.setItem("blogAnnotate", "1");
    boot(HOST, "/", "<main><p>The first page.</p></main>", {
      page: () => ({ permalink: at, title: `Page ${at}` }),
      ...more,
    });
    vi.mocked(fetch).mockImplementation(async (url: any, init?: RequestInit) => {
      fetched.push({ url: String(url), body: init?.body ? JSON.parse(String(init.body)) : undefined });
      return new Response(JSON.stringify((await answer(String(url))) || {}));
    });
  }
  const turnTo = async (permalink: string, text: string) => {
    at = permalink;
    (document.querySelector("main") as HTMLElement).innerHTML = `<p>${text}</p>`;
    for (const heard of observers) heard();
    await settle();
  };
  const log = () => [...document.querySelectorAll("#blog-annot-chat-log .bac-msg")].map((m) => m.textContent);
  const asked = () => fetched.filter((f) => f.url.includes("/page-chat?")).map((f) => /page=([^&]*)/.exec(f.url)?.[1]);

  beforeEach(() => {
    observers = [];
    vi.stubGlobal(
      "MutationObserver",
      class {
        constructor(heard: () => void) {
          observers.push(heard);
        }
        observe() {}
      },
    );
    at = "/one";
    answer = (url) => ({
      state: "idle",
      messages: url.includes("/page-chat?")
        ? [{ id: url, who: "larry", text: `about ${/%2F(\w+)(&|$)/.exec(url)?.[1]}` }]
        : [],
    });
  });

  it("moves an open chat to the new page's thread, and what was typed waits on the page it was typed on", async () => {
    bootInPlace();
    await api().chat.open();
    expect(log()).toEqual(["about one"]);
    ($("blog-annot-chat-text") as HTMLTextAreaElement).value = "half a thought";
    await turnTo("/two", "The second page.");
    expect(log()).toEqual(["about two"]);
    expect(($("blog-annot-chat-text") as HTMLTextAreaElement).value).toBe("");
    await turnTo("/one", "The first page.");
    expect(($("blog-annot-chat-text") as HTMLTextAreaElement).value).toBe("half a thought");
    await api().chat.send();
    const post = fetched.find((f) => f.body?.text === "half a thought");
    expect(post?.body).toMatchObject({ page_url: expect.stringMatching(/\/one$/), title: "Page /one" });
  });

  it("drops an answer that lands after the page has changed", async () => {
    bootInPlace();
    let land = (_: unknown) => {};
    const usual = answer;
    const slow = new Promise((ok) => {
      land = ok;
    });
    answer = (url) => (url.includes("%2Fone") ? slow : usual(url));
    api().chat.open();
    await settle();
    await turnTo("/two", "The second page.");
    land({ messages: [{ id: "late", who: "larry", text: "about one" }] });
    await settle();
    expect(log()).toEqual(["about two"]);
    expect(asked()).toHaveLength(2);
  });

  it("keeps a sent note's mark on its own page over a reload, until it is removed", async () => {
    bootInPlace({ keepSent: true });
    expect(api().comments.add({ quote: "first page", note: "why first?" }).ok).toBe(true);
    expect(await api().comments.send()).toEqual({ ok: true, count: 1 });
    expect(buffer()).toEqual([]);
    const marks = () =>
      [...document.querySelectorAll("#blog-annot-marks .bam")].map((b) => b.getAttribute("aria-label"));
    const reload = () => {
      document.head.innerHTML = "";
      bootInPlace({ keepSent: true });
    };
    reload();
    expect(marks()).toEqual(["Sent comment on: first page"]);
    await turnTo("/two", "Not the first page.");
    vi.stubGlobal("requestAnimationFrame", (f: () => void) => f());
    window.dispatchEvent(new Event("resize"));
    expect(marks()).toEqual([]);
    at = "/one";
    reload();
    (document.querySelector("#blog-annot-marks .bam") as HTMLElement).click();
    [...document.querySelectorAll<HTMLElement>("#blog-annot-pop button")]
      .find((b) => b.textContent === "Remove mark")
      ?.click();
    expect(marks()).toEqual([]);
    reload();
    expect(marks()).toEqual([]);
  });

  it("without the setting a reload drops a sent note's mark, not the note", async () => {
    bootInPlace();
    api().comments.add({ quote: "first page", note: "why first?" });
    await api().comments.send();
    expect(document.querySelectorAll("#blog-annot-marks .bam")).toHaveLength(1);
    document.head.innerHTML = "";
    bootInPlace();
    expect(document.querySelectorAll("#blog-annot-marks .bam")).toHaveLength(0);
    expect(JSON.parse(localStorage.getItem("blogAnnotateSent") || "[]")).toMatchObject([{ comment: "why first?" }]);
  });

  it("files a note under the page its box was opened on", async () => {
    bootInPlace();
    api().offer({ kind: "text", quote: "The first page." }, 5, 5);
    $("blog-annot-btn").click();
    await turnTo("/two", "The second page.");
    ($("blog-annot-text") as HTMLTextAreaElement).value = "started on one";
    $("blog-annot-send-one").click();
    await settle();
    expect(fetched.find((f) => f.url.endsWith("/blog-review"))?.body).toMatchObject({
      page_url: expect.stringMatching(/\/one$/),
      title: "Page /one",
      annotations: [{ note: "started on one" }],
    });
  });

  it("with gist: false offers no gist and asks for no token, even with one saved", async () => {
    localStorage.setItem("blogAnnotateToken", "secret");
    const prompt = vi.fn();
    vi.stubGlobal("prompt", prompt);
    bootInPlace({ gist: false });
    vi.mocked(fetch).mockImplementation(async (url: any) => {
      fetched.push({ url: String(url) });
      throw new TypeError("Failed to fetch");
    });
    api().comments.add({ quote: "first page", note: "x" });
    await api().sendToLarry();
    expect($("blog-annot-gist")).toBeNull();
    expect($("blog-annot-note").textContent).toMatch(/Your notes are kept: send them again later\.$/);
    expect(buffer()).toHaveLength(1);
    expect(prompt).not.toHaveBeenCalled();
    expect(fetched.every((f) => f.url.startsWith(`https://${HOST}/`))).toBe(true);
  });
});
