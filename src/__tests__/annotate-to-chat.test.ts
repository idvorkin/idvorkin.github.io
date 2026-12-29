// ABOUTME: The note box (assets/js/annotate.js) is the quote, one text and Send, and Send posts the note at once to
// ABOUTME: the page's Cockpit thread. One that can't go is kept: on the Review list, or on the card to copy from.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAnnotate } from "./load-annotate";

const COCKPIT = "https://box.example-tail.ts.net";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const flush = async () => {
  for (let i = 0; i < 30; i++) await Promise.resolve();
};
const el = (id: string) => document.getElementById(id) as HTMLInputElement;
const buffer = () => JSON.parse(localStorage.getItem("blogAnnotateBuffer") || "[]");
const api = () => (window as any).blogAnnotate;

let up = true; // does the Cockpit answer?
let posts: any[] = [];
let answer: () => Promise<void>; // what a delivery waits for
const said = () => posts.map((p) => p.annotations.map((a: any) => a.note));

function boot() {
  posts = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (!up) throw new TypeError("Load failed");
      if (url === `${COCKPIT}/blog-review`) {
        posts.push(JSON.parse(String(init?.body)));
        await answer();
        return json({ ok: true });
      }
      if (url === `${COCKPIT}/larry/status`) return json({ ok: true, state: "idle" });
      if (url.startsWith(`${COCKPIT}/page-chat`)) return json({ ok: true, messages: [] });
      return json([]); // GitHub open PRs
    }),
  );
  window.location.hostname = "idvork.in";
  window.location.pathname = "/foo";
  document.body.innerHTML =
    '<div id="blog-annot-meta" data-permalink="/foo" data-title="Foo" data-site-url="https://idvork.in" data-source-path="_d/foo.md" hidden></div>' +
    '<div id="content-holder"><p>The quick brown fox.</p></div>';
  localStorage.setItem("blogAnnotate", "1");
  loadAnnotate();
}

async function openNote(text = "too strong") {
  const range = document.createRange();
  range.selectNodeContents(document.querySelector("#content-holder p") as HTMLElement);
  const sel = window.getSelection() as Selection;
  sel.removeAllRanges();
  sel.addRange(range);
  document.dispatchEvent(new MouseEvent("mouseup"));
  await new Promise((r) => setTimeout(r, 30));
  el("blog-annot-btn").click();
  el("blog-annot-text").value = text;
}

describe("The note box", () => {
  beforeEach(() => {
    localStorage.clear();
    up = true;
    answer = async () => {};
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    (window as any).blogAnnotate = undefined;
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    window.location.hostname = "localhost";
    window.location.pathname = "/";
  });

  // Source: the request of 2026-12-29 that the box be a quote and a Send, with no other choices.
  it("holds the quote, one text and Send, with a × that only a touch screen shows", async () => {
    boot();
    await openNote();
    expect(document.querySelector("#blog-annot-card blockquote")?.textContent).toBe("The quick brown fox.");
    const controls = document.querySelectorAll("#blog-annot-card :is(button, input, textarea, select, a)");
    expect([...controls].map((c) => c.id)).toEqual(["blog-annot-cancel", "blog-annot-text", "blog-annot-send-one"]);
    expect(el("blog-annot-send-one").textContent).toBe("Send");
  });

  it("Send posts the note to the page's thread at once, as a plain note", async () => {
    localStorage.setItem("blogLarryCockpit", COCKPIT);
    boot();
    await flush();
    await openNote();
    el("blog-annot-send-one").click();
    await flush();
    expect(posts).toHaveLength(1);
    expect(posts[0].permalink).toBe("https://idvork.in/foo"); // the page's thread
    expect(posts[0].annotations).toEqual([
      expect.objectContaining({ quote: "The quick brown fox.", note: "too strong", intent: "note" }),
    ]);
    expect(buffer()).toEqual([]);
    expect(el("blog-annot-report").textContent).toBe("Sent to chat ✓");
  });

  it("a note sent while another is on its way goes after it; one deleted meanwhile does not", async () => {
    localStorage.setItem("blogLarryCockpit", COCKPIT);
    boot();
    await flush();
    let land = () => {};
    answer = () =>
      new Promise((done) => {
        land = done;
      });
    for (const text of ["first", "second", "third"]) {
      await openNote(text);
      el("blog-annot-send-one").click();
    }
    await flush();
    expect(said()).toEqual([["first"]]);
    // as a delete in another tab does
    const left = buffer().filter((n: any) => n.comment !== "second");
    localStorage.setItem("blogAnnotateBuffer", JSON.stringify(left));
    expect(left).toHaveLength(2);
    answer = async () => {};
    land();
    await flush();
    await flush();
    expect(said()).toEqual([["first"], ["third"]]);
    expect(buffer()).toEqual([]);
  });

  it("unreachable, keeps the note on the list and says so, then sends it when the Cockpit answers again", async () => {
    localStorage.setItem("blogLarryCockpit", COCKPIT);
    up = false;
    boot();
    await flush();
    await openNote();
    el("blog-annot-send-one").click();
    await flush();
    expect(buffer()).toMatchObject([{ comment: "too strong" }]);
    expect(el("blog-annot-report").textContent).toMatch(/Chat unreachable: saved in your comments/);
    expect(el("blog-annot-connect").hidden).toBe(false);
    up = true;
    await api().refreshLarry();
    await flush();
    expect(posts).toHaveLength(1);
    expect(buffer()).toEqual([]);
  });

  it("a reconnect leaves notes a tool added alone", async () => {
    localStorage.setItem("blogLarryCockpit", COCKPIT);
    const listed = { permalink: "/foo", quote: "q", comment: "c", ts: "2026-11-22T00:00:00Z" };
    localStorage.setItem("blogAnnotateBuffer", JSON.stringify([listed]));
    boot();
    await flush();
    await api().refreshLarry();
    await flush();
    expect(posts).toHaveLength(0);
    expect(buffer()).toEqual([listed]);
  });

  it("with no Cockpit, Send keeps the note and opens the card it can be copied from", async () => {
    localStorage.setItem("blogAnnotateToggleSeen", "1"); // a visitor, not the owner
    boot();
    await openNote();
    el("blog-annot-send-one").click();
    await flush();
    expect(buffer()).toMatchObject([{ comment: "too strong" }]);
    expect(el("blog-annot-list").textContent).toBe("1. The quick brown fox.too strong"); // with no kind before it
    expect(el("blog-annot-copy").textContent).toBe("Copy for Igor");
    expect(posts).toEqual([]);
  });
});
