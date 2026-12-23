// ABOUTME: blogAnnotate.comments (_includes/annotate.html), the page API a browser extension uses for the notes:
// ABOUTME: list, add, edit, remove, show, send and chat, with stable ids, plain text, no dialog and no surprise send.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const TAILNET = "box.example-tail.ts.net";

const loadAnnotate = () => {
  const include = readFileSync(resolve(__dirname, "../../_includes/annotate.html"), "utf8");
  const start = include.lastIndexOf("<script>");
  new Function(include.slice(start + "<script>".length, include.lastIndexOf("</script>")))();
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function stubFetch(handler: (url: string) => Response) {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return handler(url);
    }),
  );
  return calls;
}

const posts = (calls: { init?: RequestInit }[]) => calls.filter((c) => c.init?.method === "POST");
const api = () => (window as any).blogAnnotate;
const comments = () => api().comments;
const buffer = () => JSON.parse(localStorage.getItem("blogAnnotateBuffer") || "[]");
const popText = () => document.querySelector("#blog-annot-pop p")?.textContent;
const dialogs = { alert: vi.fn(), confirm: vi.fn(), prompt: vi.fn() };

function boot(hostname = TAILNET, on = false) {
  window.location.hostname = hostname;
  window.location.pathname = "/foo";
  document.documentElement.className = "";
  document.body.innerHTML =
    '<div id="blog-annot-meta" data-permalink="/foo" data-title="Foo" data-site-url="https://blog.example" hidden></div>' +
    '<div id="content-holder"><p>The quick <em>brown</em> fox. Say it again. Now say it again.</p><p>say it once</p></div>';
  if (on) localStorage.setItem("blogAnnotate", "1");
  loadAnnotate();
}

describe("blogAnnotate.comments", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    localStorage.clear();
    for (const [name, fn] of Object.entries(dialogs)) vi.stubGlobal(name, fn);
    // jsdom has no layout: every range gets a box.
    Range.prototype.getClientRects = () =>
      [{ left: 10, right: 60, top: 100, bottom: 120, width: 50, height: 20 }] as unknown as DOMRectList;
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    for (const fn of Object.values(dialogs)) {
      expect(fn).not.toHaveBeenCalled();
      fn.mockReset();
    }
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
    (window as any).blogAnnotate = undefined;
    (Range.prototype as any).getClientRects = undefined;
  });

  it("adds a note as plain text, turning Comments on, and sends nothing", () => {
    const calls = stubFetch(() => json({ state: "idle" }));
    boot();
    expect(comments().version).toBe(1);
    expect(comments().list()).toEqual([]);
    expect(api().enabled()).toBe(false);
    const added = comments().add({ quote: "quick brown  fox", note: " <b>who?</b> ", intent: "question" });
    expect(added).toEqual({ ok: true, id: expect.any(String) });
    expect(api().enabled()).toBe(true);
    expect(comments().list()).toEqual([
      { id: added.id, quote: "quick brown fox", note: "<b>who?</b>", intent: "question" },
    ]);
    expect(buffer()[0]).toMatchObject({ prefix: "The ", permalink: "/foo", suffix: expect.stringMatching(/^\. Say/) });
    expect(buffer()[0].toChat).toBeUndefined();
    expect(comments().show(added.id)).toEqual({ ok: true });
    expect(popText()).toBe("<b>who?</b>");
    expect(document.querySelector("#blog-annot-pop b")).toBeNull();
    expect(posts(calls)).toEqual([]);
  });

  it("refuses what it cannot place, and saves nothing", () => {
    stubFetch(() => json({}, 503));
    boot();
    for (const [want, why] of [
      [{ quote: "The quick", note: "  " }, /empty/],
      [{ quote: "", note: "x" }, /not on the page/],
      [{ quote: "never here", note: "x" }, /not on the page/],
      [{ quote: "ay it again", note: "x" }, /2 times/],
      [{ quote: "The quick", note: "x", intent: "shout" }, /intent/],
      [undefined, /empty/],
    ] as const)
      expect(comments().add(want).error).toMatch(why);
    expect(buffer()).toEqual([]);
    expect(api().enabled()).toBe(false);
  });

  it("keeps ids across a reload, and edits and removes by them", () => {
    stubFetch(() => json({}, 503));
    boot();
    const a = comments().add({ quote: "The quick", note: "one" }).id;
    const b = comments().add({ quote: "The quick", note: "two" }).id;
    expect(a).not.toBe(b);
    const elsewhere = { ...buffer()[0], permalink: "/bar", comment: "other page" };
    localStorage.setItem("blogAnnotateBuffer", JSON.stringify([...buffer(), elsewhere]));
    boot();
    expect(
      comments()
        .list()
        .map((n: any) => n.id),
    ).toEqual([a, b]);
    expect(comments().edit(b, { note: "two, better" })).toEqual({ ok: true });
    expect(comments().edit(b, { note: "" }).error).toMatch(/empty/);
    expect(comments().remove(a)).toEqual({ ok: true });
    expect(comments().remove(a).error).toMatch(/no waiting comment/);
    expect(comments().show("nope").error).toMatch(/no waiting comment/);
    expect(comments().list()).toEqual([{ id: b, quote: "The quick", note: "two, better", intent: "note" }]);
  });

  it("will not turn Comments on when that would send an earlier note", async () => {
    const calls = stubFetch(() => json({ state: "idle" }));
    const queued = { permalink: "/bar", quote: "q", comment: "c", ts: "t", toChat: true };
    localStorage.setItem("blogAnnotateBuffer", JSON.stringify([queued]));
    boot();
    comments().list();
    expect(comments().add({ quote: "The quick", note: "x" }).error).toMatch(/would send it/);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(api().enabled()).toBe(false);
    expect(posts(calls)).toEqual([]);
    expect(buffer()).toHaveLength(1);
  });

  it("says when a note's text has gone", () => {
    stubFetch(() => json({}, 503));
    boot();
    const { id } = comments().add({ quote: "say it once", note: "x" });
    document.querySelectorAll("#content-holder p")[1].remove();
    expect(comments().show(id).error).toMatch(/not showing/);
  });

  it("answers an error when storage is full", () => {
    stubFetch(() => json({}, 503));
    boot();
    const set = vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(comments().add({ quote: "The quick", note: "x" }).error).toMatch(/could not save/);
    set.mockRestore();
  });

  it("send posts what the button would, clears it, and counts it", async () => {
    const calls = stubFetch((url) => json(url.includes("/blog-review") ? { ok: true } : { state: "idle" }));
    boot(TAILNET, true);
    expect((await comments().send()).error).toMatch(/no comments/);
    comments().add({ quote: "The quick", note: "one" });
    comments().add({ quote: "say it once", note: "two" });
    const sending = comments().send();
    expect((await comments().send()).error).toMatch(/already/);
    expect(comments().remove(comments().list()[0].id).error).toMatch(/already/);
    expect(await sending).toEqual({ ok: true, count: 2 });
    expect(posts(calls)).toHaveLength(1);
    const body = JSON.parse(String(posts(calls)[0].init?.body));
    expect(body.annotations.map((n: any) => n.note)).toEqual(["one", "two"]);
    expect(comments().list()).toEqual([]);
    expect(document.querySelectorAll("#blog-annot-marks .bam[data-sent]")).toHaveLength(2);
  });

  it("a failed send keeps the notes and opens nothing", async () => {
    stubFetch(() => json({}, 500));
    boot(TAILNET, true);
    comments().add({ quote: "The quick", note: "one" });
    expect((await comments().send()).error).toMatch(/1 of 1 not sent.*500/);
    expect(comments().list()).toHaveLength(1);
    expect((document.getElementById("blog-annot-modal") as HTMLElement).style.display).not.toBe("flex");
  });

  it("with no Larry in this browser, send and chat say so without asking", async () => {
    const calls = stubFetch(() => json({}, 500));
    localStorage.setItem("blogAnnotateOwner", "1");
    boot("idvork.in");
    comments().add({ quote: "The quick", note: "one" });
    expect((await comments().send()).error).toMatch(/isn't connected/);
    expect((await comments().chat()).error).toMatch(/isn't connected/);
    expect(posts(calls)).toEqual([]);
  });

  it("chat reads the page's thread", async () => {
    const calls = stubFetch((url) =>
      url.includes("/page-chat")
        ? json({ messages: [{ id: "m1", who: "larry", ts: "2026-12-23T08:00:00-08:00", text: "<b>hi</b>" }] })
        : json({ state: "idle" }),
    );
    boot();
    expect(await comments().chat()).toEqual({
      messages: [{ author: "larry", time: "2026-12-23T08:00:00-08:00", text: "<b>hi</b>" }],
    });
    expect(posts(calls)).toEqual([]);
    vi.unstubAllGlobals();
    for (const [name, fn] of Object.entries(dialogs)) vi.stubGlobal(name, fn);
    stubFetch(() => json({}, 500));
    expect((await comments().chat()).error).toMatch(/500/);
  });
});
