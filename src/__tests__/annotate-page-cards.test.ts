// ABOUTME: The chat panel as cards (assets/js/annotate.js, Cockpit story 501): one card per question when the
// ABOUTME: Cockpit sends `cards`, a follow-up carries reply_to, and without `cards` the messages show as before.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAnnotate } from "./load-annotate";

const TAILNET = "box.example-tail.ts.net";
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

type Row = { id: string; who: string; text: string; receipt?: string };
type Card = Record<string, unknown> & { id: string; rows: string[] };

const api = () => (window as any).blogAnnotate;
const q = <T extends HTMLElement>(sel: string) => document.querySelector(`#blog-annot-chat ${sel}`) as T;
const cards = () => Array.from(document.querySelectorAll<HTMLElement>("#blog-annot-chat .baq"));
const box = () => q<HTMLTextAreaElement>("textarea");
const part = (card: HTMLElement, name: string) => card.querySelector<HTMLElement>(`.baq-${name}`);
const says = (card: HTMLElement) => card.querySelector(".baq-foot span")?.textContent;
const type = (text: string) => {
  box().value = text;
  box().dispatchEvent(new Event("input"));
};

// A Cockpit with one thread; `cards` undefined is one from before the cards.
let rows: Row[];
let filed: Card[] | undefined;
let posts: Record<string, unknown>[];
let refuse: boolean;

function cockpit() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (!url.includes("/page-chat")) return json({ state: "idle" });
      if (init?.method === "POST") {
        const body = JSON.parse(String(init.body));
        posts.push(body);
        if (refuse) return json({ ok: false }, 500);
        return json({ ok: true, messages: [{ id: body.id, who: "igor", text: body.text }] });
      }
      const after = new URL(url).searchParams.get("after");
      const from = rows.findIndex((m) => m.id === after) + 1;
      return json({ ok: true, thread: "t", messages: rows.slice(from), receipts: {}, cards: filed });
    }),
  );
}

function boot() {
  window.location.hostname = TAILNET;
  window.location.pathname = "/foo";
  document.head.innerHTML = "";
  document.body.innerHTML =
    '<div id="blog-annot-meta" data-permalink="/foo" data-title="Foo" data-site-url="https://blog.example" hidden></div>' +
    '<div id="content-holder"><p>The quick brown fox.</p></div>';
  localStorage.setItem("blogAnnotate", "1");
  loadAnnotate();
}

describe("Chat panel as cards", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    localStorage.clear();
    posts = [];
    refuse = false;
    rows = [
      { id: "open", who: "system", text: "Page details" },
      { id: "q1", who: "igor", text: "How are you ranking them?" },
      { id: "a1", who: "larry", text: "**Three scores**, added up." },
      { id: "q2", who: "igor", text: "Did you read them all?" },
      { id: "a2", who: "larry", text: "All of them.\n\nThe last few changed <b>nothing</b>." },
      { id: "q3", who: "igor", text: "Add a section on tools" },
    ];
    filed = [
      {
        id: "q1",
        title: "How are you ranking them?",
        state: "answered",
        says: "Answered",
        rows: ["q1", "a1"],
        answer: "a1",
      },
      {
        id: "q2",
        title: "Did you read them all?",
        state: "answered",
        says: "Answered",
        rows: ["q2", "a2"],
        answer: "a2",
      },
      { id: "q3", title: "Add a section on tools", state: "working", says: "Working on it", rows: ["q3"] },
    ];
    cockpit();
    boot();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
    (window as any).blogAnnotate = undefined;
    document.documentElement.classList.remove("blog-annot-off");
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    window.location.hostname = "localhost";
    window.location.pathname = "/";
  });

  it("draws one card per question, with the opening of its answer and where it stands", async () => {
    await api().chat.open();
    expect(document.querySelectorAll("#blog-annot-chat .bac-msg")).toHaveLength(0);
    expect(cards().map((c) => part(c, "title")?.textContent)).toEqual(filed?.map((c) => c.title));
    expect(cards().map(says)).toEqual(["Answered", "Answered", "Working on it"]);
    expect(part(cards()[0], "answer")?.querySelector("strong")?.textContent).toBe("Three scores");
    expect(part(cards()[0], "more")?.hidden).toBe(true);
    expect(part(cards()[1], "answer")?.textContent).toBe("All of them.");
    expect(part(cards()[1], "more")?.hidden).toBe(false);
    expect(part(cards()[2], "doing")?.textContent).toBe("Larry has it");
    expect(box().placeholder).toBe("Ask a new question");
    expect(q(".bac-head b").textContent).toBe("Questions on this page");
  });

  it("More opens the whole of it, as messages and never as markup; Less folds it", async () => {
    await api().chat.open();
    part(cards()[1], "more")?.click();
    const all = Array.from(cards()[1].querySelectorAll(".bac-msg"));
    expect(all.map((m) => m.getAttribute("data-who"))).toEqual(["igor", "larry"]);
    expect(all[1].textContent).toContain("<b>nothing</b>");
    expect(part(cards()[1], "more")?.textContent).toBe("Less");
    part(cards()[1], "more")?.click();
    expect(cards()[1].querySelector(".bac-msg")).toBeNull();
  });

  it("Ask about this sends reply_to, and shows the follow-up inside its card", async () => {
    await api().chat.open();
    part(cards()[0], "ask")?.click();
    expect(q(".baq-about").hidden).toBe(false);
    expect(q(".baq-about span").textContent).toBe("About: How are you ranking them?");
    expect(document.activeElement).toBe(box());
    type("Who gave the scores?");
    await api().chat.send();
    expect(posts[0].reply_to).toBe("q1");
    expect(cards()).toHaveLength(3);
    expect(part(cards()[0], "then")?.textContent).toBe("You: Who gave the scores?");
    expect(says(cards()[0])).toBe("Sent");
    expect(q(".baq-about").hidden).toBe(true);

    // the Cockpit files it, with the answer
    const id = String(posts[0].id);
    rows.push({ id, who: "igor", text: "Who gave the scores?" }, { id: "a4", who: "larry", text: "One reader each." });
    filed = filed?.map((c) =>
      c.id === "q1"
        ? {
            ...c,
            rows: ["q1", "a1", id, "a4"],
            more: [
              { id, words: "Who gave the scores?" },
              { id: "a4", words: "One reader each." },
            ],
          }
        : c,
    );
    const others = cards().slice(1);
    await vi.advanceTimersByTimeAsync(4000);
    expect(part(cards()[0], "then")?.textContent).toBe("You: Who gave the scores?Larry: One reader each.");
    expect(says(cards()[0])).toBe("Answered");
    expect(cards().slice(1)).toEqual(others); // a card that did not change is left alone
    expect(cards()[1]).toBe(others[0]);
  });

  it("the box starts a new question, also after New question let go of a card", async () => {
    await api().chat.open();
    part(cards()[0], "ask")?.click();
    expect(cards()[0].hasAttribute("data-on")).toBe(true);
    q(".baq-about button").click();
    expect(cards()[0].hasAttribute("data-on")).toBe(false);
    type("Is there a list?");
    await api().chat.send();
    expect("reply_to" in posts[0]).toBe(false);
    expect(cards()).toHaveLength(4);
    expect(part(cards()[3], "title")?.textContent).toBe("Is there a list?");
    expect(says(cards()[3])).toBe("Sent");
  });

  it("a follow-up that did not go says so on its card; Edit puts back its words and its card", async () => {
    await api().chat.open();
    refuse = true;
    part(cards()[0], "ask")?.click();
    type("Who gave the scores?");
    await api().chat.send();
    const row = cards()[0].querySelector(".bac-unsent") as HTMLElement;
    expect(row.textContent).toContain("Not sent");
    row.querySelectorAll("button")[1].click();
    expect(cards()[0].querySelector(".bac-unsent")).toBeNull();
    expect(box().value).toBe("Who gave the scores?");
    expect(q(".baq-about span").textContent).toBe("About: How are you ranking them?");
    refuse = false;
    await api().chat.send();
    expect(posts[1]).toMatchObject({ id: posts[0].id, reply_to: "q1" });
  });

  it("a draft of a follow-up is still one after a reload", async () => {
    await api().chat.open();
    part(cards()[1], "ask")?.click();
    type("half a thou");
    api().close();
    (window as any).blogAnnotate = undefined;
    boot();
    await api().chat.open();
    expect(box().value).toBe("half a thou");
    await api().chat.send();
    expect(posts[0].reply_to).toBe("q2");
  });

  it("shows the last six lines of a long card, and how many came before", async () => {
    const more = Array.from({ length: 8 }, (_, i) => ({ id: `m${i}`, words: `line ${i}` }));
    rows.push(...more.map((m, i) => ({ id: m.id, who: i % 2 ? "larry" : "igor", text: m.words })));
    filed = [{ ...(filed as Card[])[0], rows: ["q1", "a1", ...more.map((m) => m.id)], more }];
    await api().chat.open();
    expect(part(cards()[0], "then")?.children).toHaveLength(6);
    expect(part(cards()[0], "more")?.textContent).toBe("More, with 2 earlier");
  });

  it("a Cockpit without cards shows the messages, and one that gains them turns to cards", async () => {
    const later = filed;
    filed = undefined;
    await api().chat.open();
    expect(cards()).toHaveLength(0);
    expect(document.querySelectorAll("#blog-annot-chat .bac-msg")).toHaveLength(rows.length);
    expect(box().placeholder).toBe("Talk to Larry about this page…");
    filed = later;
    await vi.advanceTimersByTimeAsync(4000);
    expect(cards()).toHaveLength(3);
    expect(document.querySelectorAll("#blog-annot-chat .bac-msg")).toHaveLength(0);
    filed = undefined;
    await vi.advanceTimersByTimeAsync(4000);
    expect(cards()).toHaveLength(0);
    expect(document.querySelectorAll("#blog-annot-chat .bac-msg")).toHaveLength(rows.length);
  });
});
