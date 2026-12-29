// ABOUTME: The comment tool as a loader that is not a page uses it (FOR A LOADER THAT IS NOT A PAGE in
// ABOUTME: assets/js/annotate.js): a transport instead of fetch, a root for its parts, and close().

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAnnotate } from "./load-annotate";

const w = window as any;
const api = () => w.blogAnnotate;
const PAGE = "<main><p>The quick brown fox jumps.</p>\n<p>Another line here.</p></main>";
const FOX_PLACE = '\nPlace: p:nth-of-type(1), after "The", before "jumps. Another line here."';
const settle = () => vi.advanceTimersByTimeAsync(0);

type Sent = { page_url: string; title: string; text: string; id: string };
let sent: Sent[] = [];
let reads: { page: string; after?: string }[] = [];
let thread: { id: string; who: string; text: string }[] = [];
let fetched: string[] = [];
let sendWith: (m: Sent) => unknown;
const ORIGIN = window.location.origin;

function transport(extra: Record<string, unknown> = {}) {
  return {
    send: vi.fn((m: Sent) => {
      sent.push(m);
      return sendWith(m);
    }),
    read: vi.fn((q: { page: string; after?: string }) => {
      reads.push(q);
      const from = q.after ? thread.findIndex((m) => m.id === q.after) + 1 : 0;
      return Promise.resolve({ ok: true, messages: thread.slice(from), receipts: {} });
    }),
    ...extra,
  };
}

// A closed root, as the extension gives it. The test keeps the only reference.
function closedRoot() {
  const host = document.createElement("div");
  document.documentElement.appendChild(host);
  w.annotateRoot = host.attachShadow({ mode: "closed" });
  return { host, root: w.annotateRoot as ShadowRoot };
}

const inTool = (id: string) => (w.annotateRoot || document).querySelector(`#${id}`) as HTMLElement;
const note = () => inTool("blog-annot-text") as HTMLTextAreaElement;

function select(text = "quick brown fox") {
  const node = document.querySelector("main p")?.firstChild as Text;
  const range = document.createRange();
  range.setStart(node, node.data.indexOf(text));
  range.setEnd(node, node.data.indexOf(text) + text.length);
  const s = window.getSelection() as Selection;
  s.removeAllRanges();
  s.addRange(range);
  document.dispatchEvent(new Event("mouseup"));
  vi.advanceTimersByTime(20);
  inTool("blog-annot-btn").click();
}

function type(text: string) {
  note().value = text;
  note().dispatchEvent(new Event("input", { bubbles: true }));
}

// happy-dom holds a MutationObserver's callback by a WeakRef alone, so a garbage collection in mid-test ends the
// observing, as no browser does. Tests of a page that changes in place then fail now and again.
class StrongRef {
  constructor(private target: unknown) {}
  deref() {
    return this.target;
  }
}

// A comment kept on the page and not sent, as a tool adds one.
const keepNote = (text: string, quote = "quick brown fox") => {
  expect(api().comments.add({ quote, note: text })).toMatchObject({ ok: true });
};
// The comments here that are not sent, as the bar's menu puts it, and their Send.
const waiting = () => inTool("blog-annot-more-count").textContent;
const sendKept = () => {
  inTool("blog-annot-open").click();
  inTool("blog-annot-send-all").click();
};
const larry = () => [inTool("blog-annot-larry-dot").dataset.state, inTool("blog-annot-larry-says").textContent];
const press = (init: KeyboardEventInit, at: EventTarget = note()) =>
  at.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, composed: true, ...init }));

beforeEach(() => {
  vi.stubGlobal("WeakRef", StrongRef);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
  localStorage.clear();
  document.documentElement.className = "";
  sent = [];
  reads = [];
  thread = [];
  fetched = [];
  sendWith = (m) => {
    thread.push({ id: m.id, who: "igor", text: m.text });
    return Promise.resolve({ ok: true, messages: [{ id: m.id }] });
  };
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => {
      fetched.push(String(url));
      return Promise.reject(new Error("no fetch here"));
    }),
  );
  Range.prototype.getClientRects = () =>
    [{ left: 10, right: 60, top: 100, bottom: 120, width: 50, height: 20 }] as unknown as DOMRectList;
  // not localhost, not a tailnet: a site that knows nothing of the Cockpit
  window.location.hostname = "news.example";
  window.location.port = "";
  (window.location as any).origin = "https://news.example";
  window.location.pathname = "/story";
  document.title = "A story";
  document.body.innerHTML = PAGE;
});

afterEach(() => {
  api()?.close();
  w.annotateRoot?.host?.remove();
  w.annotateTransport = undefined;
  w.annotateRoot = undefined;
  w.blogAnnotate = undefined;
  w.blogAnnotateSettings = undefined;
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  document.body.innerHTML = "";
  window.location.hostname = "localhost";
  (window.location as any).origin = ORIGIN;
  window.location.pathname = "/";
});

// What a loader's `talk.open()` gives: shaped as a MediaRecorder, with close() and level().
class LoaderRecorder {
  state = "inactive";
  mimeType = "audio/webm;codecs=opus";
  closed = 0;
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstart: ((e: { timeStamp: number }) => void) | null = null;
  onstop: (() => void) | null = null;
  start() {
    this.state = "recording";
    this.onstart?.({ timeStamp: performance.now() });
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["webm-bytes"]) });
    this.onstop?.();
  }
  level?: () => number = () => 0.1;
  close() {
    this.closed++;
  }
}

describe("annotateTransport", () => {
  it("turns Comments on with no toggle, pairing or Talk, and asks nobody anything", async () => {
    w.annotateTransport = transport();
    loadAnnotate();
    await vi.advanceTimersByTimeAsync(180_000);
    expect(api().enabled()).toBe(true);
    for (const id of ["toggle", "bar", "connect", "talk", "talkbox"])
      expect(document.getElementById(`blog-annot-${id}`), id).toBeNull();
    expect(document.getElementById("blog-annot-chat-toggle")).not.toBeNull();
    expect([fetched, sent, reads]).toEqual([[], [], []]);
  });

  it("sends nothing before Send, and then the quote, the note, the title and the address only", async () => {
    w.annotateTransport = transport();
    loadAnnotate();
    keepNote("why this one?");
    select();
    type("half a thought");
    press({ key: "Escape" });
    await vi.advanceTimersByTimeAsync(120_000);
    expect(sent).toEqual([]);

    select("jumps");
    type("too fast");
    inTool("blog-annot-send-one").click();
    await settle();
    expect(sent).toEqual([
      { page_url: "https://news.example/story", title: "A story", text: expect.any(String), id: expect.any(String) },
    ]);
    expect(sent[0].text).toBe(
      '"jumps" — too fast\nPlace: p:nth-of-type(1), after "The quick brown fox", before ". Another line here."',
    );
    // the one kept before still waits for its own Send
    expect(waiting()).toBe("1 not sent, 1 unfinished");
    sendKept();
    await vi.advanceTimersByTimeAsync(10);
    expect(sent[1].text).toBe(`"quick brown fox" — why this one?${FOX_PLACE}`);
    expect(fetched).toEqual([]);
  });

  // Source: the request of 2026-12-29 that Enter twice sends, and the extension's rule that a page can't press Send.
  it("two quick presses of Enter send; line breaks the page or a paste puts in the box do not", async () => {
    closedRoot();
    w.annotateTransport = transport();
    loadAnnotate();
    select();
    type("said aloud");
    type("said aloud\n");
    type("said aloud\n\n");
    type("said aloud\n\nand more\n\n");
    type("said aloud");
    press({ key: "Enter" });
    type("said aloud\n");
    type("said aloud\n\n"); // one press, and a line break of the page's own
    press({ key: "Enter", ctrlKey: true }, document.body); // made by the page
    await settle();
    expect(sent).toEqual([]);
    expect(note().value).toBe("said aloud\n\n");

    vi.advanceTimersByTime(1000);
    type("said aloud");
    press({ key: "Enter" });
    type("said aloud\n");
    vi.advanceTimersByTime(200);
    press({ key: "Enter" });
    type("said aloud\n\n");
    await settle();
    expect(sent.map((m) => m.text)).toEqual([`"quick brown fox" — said aloud${FOX_PLACE}`]);
    expect(note()).toBeNull();
  });

  it("Ctrl+Enter in the box sends", async () => {
    closedRoot();
    w.annotateTransport = transport();
    loadAnnotate();
    select();
    type("by the keys");
    press({ key: "Enter", ctrlKey: true });
    await settle();
    expect(sent.map((m) => m.text)).toEqual([`"quick brown fox" — by the keys${FOX_PLACE}`]);
  });

  it("an empty note is not sent", () => {
    w.annotateTransport = transport();
    loadAnnotate();
    select();
    inTool("blog-annot-send-one").click();
    expect(sent).toEqual([]);
    expect(note()).not.toBeNull();
  });

  it("keeps a note that did not go, says why, and never sends it again by itself", async () => {
    w.annotateTransport = transport();
    sendWith = () => Promise.reject(new Error("the helper is not running"));
    loadAnnotate();
    select();
    type("hello");
    inTool("blog-annot-send-one").click();
    await settle();
    expect(inTool("blog-annot-report").textContent).toContain("the helper is not running");
    api().chat.open();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(sent).toHaveLength(1);

    sendWith = () => Promise.resolve({ ok: true });
    inTool("blog-annot-open").click();
    (document.querySelector("[data-retry]") as HTMLElement).click();
    await settle();
    expect(sent).toHaveLength(2);
    expect(sent[1].id).toBe(sent[0].id);
  });

  it("an answer that is no answer, a throw and silence are all failures", async () => {
    w.annotateTransport = transport();
    loadAnnotate();
    const why = async (answer: () => unknown, wait = 0) => {
      sendWith = answer;
      select();
      type("x");
      inTool("blog-annot-send-one").click();
      await vi.advanceTimersByTimeAsync(wait);
      return inTool("blog-annot-report").textContent;
    };
    expect(await why(() => undefined)).toContain("there was no answer");
    expect(await why(() => Promise.resolve({ ok: false, error: "not on this site" }))).toContain("not on this site");
    expect(
      await why(() => {
        throw new Error("broken");
      }),
    ).toContain("broken");
    expect(await why(() => new Promise(() => {}), 20_000)).toContain("Sending it again is safe");
  });

  // Source: the request of 2026-12-29 that the connection show as a health dot, through the browser helper too.
  it("without a way to ask, says how the last send went, and nothing before the first", async () => {
    w.annotateTransport = transport();
    loadAnnotate();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(larry()).toEqual(["untried", "Larry: not tried yet"]);
    expect((inTool("blog-annot-check") as HTMLButtonElement).disabled).toBe(true);
    keepNote("first");
    await api().comments.send();
    expect(larry()).toEqual(["idle", "Larry: connected"]);
    sendWith = () => Promise.reject(new Error("the helper is not running"));
    keepNote("second");
    await api().comments.send();
    expect(larry()).toEqual(["down", "Larry: the last try failed (the helper is not running)"]);
  });

  it("asks the loader's status each minute and on a tap, and tells it nothing about the page", async () => {
    let now = async (): Promise<unknown> => ({ state: "busy", queued: 2 });
    const status = vi.fn(() => now());
    w.annotateTransport = transport({ status });
    loadAnnotate();
    await settle();
    expect(larry()).toEqual(["busy", "Larry: busy, 2 queued"]);
    now = async () => {
      throw new Error("the helper is not running");
    };
    await vi.advanceTimersByTimeAsync(60_000);
    expect(larry()).toEqual(["down", "Larry: the last try failed (the helper is not running)"]);
    now = async () => ({ state: "idle" });
    inTool("blog-annot-more").click();
    inTool("blog-annot-check").click();
    await settle();
    expect(larry()).toEqual(["idle", "Larry: idle, ready"]);
    expect(inTool("blog-annot-more").getAttribute("aria-expanded")).toBe("true"); // to read what it says now
    expect(status).toHaveBeenCalledTimes(3);
    expect(status.mock.calls.flat().filter((given) => given !== undefined)).toEqual([]);
    expect([fetched, sent, reads]).toEqual([[], [], []]);
  });

  it("reads nothing for a page nothing was sent from, then shows the answers", async () => {
    w.annotateTransport = transport();
    loadAnnotate();
    await api().chat.open();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(reads).toEqual([]);
    expect(inTool("blog-annot-chat-status").textContent).toContain("Nothing has gone to Larry");

    (inTool("blog-annot-chat-text") as HTMLTextAreaElement).value = "hello there";
    api().chat.send();
    await settle();
    expect(sent[0]).toEqual({
      page_url: "https://news.example/story",
      title: "A story",
      text: "hello there",
      id: expect.any(String),
    });
    thread.push({ id: "l1", who: "larry", text: "hi" });
    await vi.advanceTimersByTimeAsync(9000);
    expect(reads[0]).toEqual({ page: "https://news.example/story" });
    expect(reads.at(-1)?.after).toBeDefined();
    expect(inTool("blog-annot-chat-log").textContent).toContain("hi");
    expect(inTool("blog-annot-chat-status").textContent).toBe("");
    expect(fetched).toEqual([]);
  });

  it("in Chat, line breaks never send, however they come; Enter and the button do", async () => {
    w.annotateTransport = transport();
    loadAnnotate();
    await api().chat.open();
    const box = inTool("blog-annot-chat-text") as HTMLTextAreaElement;
    const put = (text: string, inputType: string) => {
      box.value += text;
      box.dispatchEvent(new InputEvent("input", { bubbles: true, inputType }));
    };
    const enter = () =>
      box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    put("typed", "insertText");
    put("\n", "insertLineBreak");
    put("\n", "insertLineBreak");
    put("inserted\n\n", "insertText");
    put("dictated\n\n", "insertReplacementText");
    put("composed\n\n", "insertCompositionText");
    put("pasted\n\n", "insertFromPaste");
    put("no type\n\n", "");
    await settle();
    expect(sent).toEqual([]);
    expect(box.value).toContain("typed");

    enter();
    await settle();
    expect(sent).toHaveLength(1);
    expect(box.value).toBe("");
    put("by the button\n\n", "insertText");
    inTool("blog-annot-chat-send").click();
    await settle();
    expect(sent[1].text).toBe("by the button");
  });

  it("sends with an element of the page named TextBox about", async () => {
    document.body.insertAdjacentHTML("beforeend", '<form id="TextBox"><input name="dictating"></form>');
    w.TextBox = document.getElementById("TextBox"); // as a browser does for an id
    try {
      w.annotateTransport = transport();
      loadAnnotate();
      select();
      type("my note");
      inTool("blog-annot-send-one").click();
      await settle();
      expect(sent.map((m) => m.text)).toEqual([`"quick brown fox" — my note${FOX_PLACE}`]);
      expect(note()).toBeNull();
    } finally {
      Reflect.deleteProperty(w, "TextBox");
    }
  });

  describe("reading after a Send", () => {
    async function say(text: string) {
      await api().chat.open();
      (inTool("blog-annot-chat-text") as HTMLTextAreaElement).value = text;
      api().chat.send();
      await vi.advanceTimersByTimeAsync(30000);
    }

    it("a refused Send starts no reading", async () => {
      sendWith = () => Promise.resolve({ ok: false, error: "this site is on the block list" });
      w.annotateTransport = transport();
      loadAnnotate();
      await say("hello");
      expect(sent).toHaveLength(1);
      expect(reads).toEqual([]);
    });

    it.each([
      ["taken", () => Promise.resolve({ ok: true, messages: [] })],
      ["lost, as the loader says", () => Promise.resolve({ ok: false, error: "no answer", unknown: true })],
      ["lost, by an error", () => Promise.reject(new Error("gone"))],
      ["never answered", () => new Promise(() => {})],
    ])("a Send that was %s does", async (_, answer) => {
      sendWith = answer;
      w.annotateTransport = transport();
      loadAnnotate();
      await say("hello");
      expect(sent).toHaveLength(1);
      expect(reads.length).toBeGreaterThan(0);
    });

    it("a refused Send does not end the reading an earlier one began", async () => {
      w.annotateTransport = transport();
      loadAnnotate();
      await say("one");
      sendWith = () => Promise.resolve({ ok: false, error: "no" });
      const before = reads.length;
      await say("two");
      expect(reads.length).toBeGreaterThan(before);
    });
  });

  // Asked for 2026-12-28: no Copy beside Send while Larry is connected.
  it("shows Copy beside Send only while the way to Larry fails", async () => {
    const t = transport();
    w.annotateTransport = t;
    loadAnnotate();
    await api().chat.open();
    expect(inTool("blog-annot-chat-copy").hidden).toBe(true);
    (inTool("blog-annot-chat-text") as HTMLTextAreaElement).value = "hello";
    api().chat.send();
    t.read.mockRejectedValue(new Error("the helper stopped"));
    await vi.advanceTimersByTimeAsync(5000);
    expect(inTool("blog-annot-chat-copy").hidden).toBe(false);
  });

  it("shows a failed read's own words, with no address and no Details", async () => {
    const t = transport();
    t.read = vi.fn(() => Promise.reject(new Error("the helper stopped")));
    w.annotateTransport = t;
    loadAnnotate();
    await api().chat.open();
    (inTool("blog-annot-chat-text") as HTMLTextAreaElement).value = "hello";
    api().chat.send();
    await vi.advanceTimersByTimeAsync(5000);
    const line = inTool("blog-annot-chat-status").textContent || "";
    expect(line).toContain("Can't reach Larry: the helper stopped");
    expect(line).not.toContain("news.example");
    expect(inTool("blog-annot-chat-details")).toBeNull();
  });

  it("leaves nothing in the site's own storage, and uses the transport's when it has one", () => {
    const held = new Map<string, string>();
    const storage = {
      getItem: (k: string) => held.get(k) ?? null,
      setItem: (k: string, v: string) => void held.set(k, v),
      removeItem: (k: string) => void held.delete(k),
      key: (i: number) => [...held.keys()][i] ?? null,
      get length() {
        return held.size;
      },
    };
    w.annotateTransport = transport({ storage });
    loadAnnotate();
    select();
    type("private words");
    expect([...held.values()].join()).toContain("private words");
    inTool("blog-annot-send-one").click();
    expect(held.get("blogAnnotateBuffer")).toContain("private words");
    expect(localStorage.length).toBe(0);
  });

  it("ignores what the page says about itself, its flags and its shortcut", () => {
    document.body.innerHTML = `<div id="blog-annot-meta" data-permalink="/elsewhere" data-site-url="https://other.example" data-title="Fake"></div>${PAGE}`;
    window.location.hash = "#larry-cockpit=https://evil.example-tail.ts.net";
    w.annotateTransport = transport();
    loadAnnotate();
    select();
    type("a");
    inTool("blog-annot-send-one").click();
    return settle().then(() => {
      expect(sent[0].page_url).toBe("https://news.example/story");
      expect(sent[0].title).toBe("A story");
      expect(document.getElementById("blog-annot-ask")).toBeNull();
      window.location.hash = "";
    });
  });

  it("names a page by its query when the page setting does", async () => {
    let v = "one";
    w.annotateTransport = transport();
    loadAnnotate({ page: () => ({ permalink: `/watch?v=${v}`, title: v }) });
    select();
    type("first");
    inTool("blog-annot-send-one").click();
    await settle();
    v = "two";
    select();
    type("second");
    inTool("blog-annot-send-one").click();
    await settle();
    expect(sent.map((m) => [m.page_url, m.title])).toEqual([
      ["https://news.example/watch?v=one", "one"],
      ["https://news.example/watch?v=two", "two"],
    ]);
  });

  it("counts, lists and sends this page's comments only", async () => {
    let v = "one";
    w.annotateTransport = transport();
    loadAnnotate({ page: () => ({ permalink: `/watch?v=${v}`, title: v }) });
    // as a video site does: a new address, and new content under it
    const moveTo = async (next: string) => {
      v = next;
      document.querySelector("main")?.appendChild(document.createElement("p"));
      await vi.advanceTimersByTimeAsync(400);
    };
    keepNote("on one");
    await moveTo("two");
    expect(waiting()).toBe("");
    keepNote("on two");
    expect(waiting()).toBe("1 not sent");
    inTool("blog-annot-open").click();
    expect(inTool("blog-annot-list").textContent).toContain("on two");
    expect(inTool("blog-annot-list").textContent).not.toContain("on one");
    inTool("blog-annot-close").click();
    sendKept();
    await settle();
    expect(sent.map((m) => m.text)).toEqual([`"quick brown fox" — on two${FOX_PLACE}`]);
    await moveTo("one");
    expect(waiting()).toBe("1 not sent");
  });

  it("one storage for several sites keeps each site's comments and drafts apart", async () => {
    const t = transport();
    const goTo = (host: string) => {
      api()?.close();
      window.location.hostname = host;
      (window.location as any).origin = `https://${host}`;
      w.annotateTransport = t;
      loadAnnotate();
    };
    goTo("news.example");
    keepNote("kept on news", "jumps");
    select();
    type("half typed on news");
    goTo("other.example");
    expect(waiting()).toBe("");
    select();
    expect(note().value).toBe("");
    inTool("blog-annot-cancel").click();
    await api().comments.send();
    expect(sent).toEqual([]);
    goTo("news.example");
    expect(waiting()).toBe("1 not sent, 1 unfinished");
    select();
    expect(note().value).toBe("half typed on news");
  });

  it("follows a site that replaces its whole body, and sets its title last", async () => {
    let path = "/one";
    closedRoot();
    w.annotateTransport = transport();
    loadAnnotate({ page: () => ({ permalink: path, title: document.title }) });
    await api().chat.open();
    path = "/two";
    const body = document.createElement("body");
    body.innerHTML = PAGE;
    document.body.replaceWith(body);
    await vi.advanceTimersByTimeAsync(400);
    document.title = "Two";
    (inTool("blog-annot-chat-text") as HTMLTextAreaElement).value = "hello";
    api().chat.send();
    await settle();
    expect(sent[0]).toMatchObject({ page_url: "https://news.example/two", title: "Two" });
  });

  it("a very long quote gives way to the note", async () => {
    document.body.innerHTML = `<main><p>${"word ".repeat(2000)}</p></main>`;
    w.annotateTransport = transport();
    loadAnnotate();
    select((document.querySelector("main p") as HTMLElement).textContent as string);
    type("too long");
    inTool("blog-annot-send-one").click();
    await settle();
    expect(sent[0].text.length).toBeLessThan(1600);
    expect(sent[0].text.split("\n")[0].endsWith('…" — too long')).toBe(true);
  });

  it("an element with that id, or half a transport, is not one", () => {
    document.body.innerHTML = `<div id="annotateTransport"></div><div id="annotateRoot"></div>${PAGE}`;
    w.annotateTransport = document.getElementById("annotateTransport");
    w.annotateRoot = document.getElementById("annotateRoot");
    loadAnnotate();
    expect(api().enabled()).toBe(false);
    expect(document.querySelector("#annotateRoot *")).toBeNull();
    expect(document.getElementById("blog-annot-toggle")).not.toBeNull();
  });
});

describe("annotateRoot", () => {
  it("puts every part and style in a closed root, and none in the page", async () => {
    const { root } = closedRoot();
    w.annotateTransport = transport();
    loadAnnotate();
    select();
    type("unseen by the page");
    inTool("blog-annot-send-one").click();
    await settle();
    thread.push({ id: "l1", who: "larry", text: "the answer" });
    await api().chat.open();
    await settle();
    expect(root.textContent).toContain("the answer");
    expect(document.querySelectorAll('[id^="blog-annot"]')).toHaveLength(0);
    const page = document.documentElement.outerHTML;
    expect(page).not.toContain("the answer");
    expect(page).not.toContain("unseen by the page");
  });

  it("Escape in the note box closes it, keeps the words, and is not the page's Escape", () => {
    const { root } = closedRoot();
    w.annotateTransport = transport();
    const pageKeys: string[] = [];
    const heard = (e: Event) => pageKeys.push((e as KeyboardEvent).key);
    document.addEventListener("keydown", heard);
    loadAnnotate();
    select();
    type("half a thou");
    note().dispatchEvent(new KeyboardEvent("keydown", { key: "k", bubbles: true, composed: true }));
    note().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }));
    expect(root.querySelector("#blog-annot-text")).toBeNull();
    expect(pageKeys).toEqual([]);
    document.removeEventListener("keydown", heard);
    select();
    expect(note().value).toBe("half a thou");
  });

  it("Escape closes the note box when the focus is on the page too", () => {
    const { root } = closedRoot();
    loadAnnotate();
    api().set(true);
    select();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(root.querySelector("#blog-annot-text")).toBeNull();
  });

  it("a press inside the note box is left alone", () => {
    closedRoot();
    w.annotateTransport = transport();
    loadAnnotate();
    select();
    const press = new MouseEvent("mousedown", { bubbles: true, composed: true, cancelable: true });
    note().dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);
  });

  it("works without a transport, turned off and on as before", () => {
    const { root } = closedRoot();
    loadAnnotate();
    expect(root.querySelector("#blog-annot-toggle")).not.toBeNull();
    api().set(true);
    expect(root.querySelector(".blog-annot-off")).toBeNull();
    api().set(false);
    expect(root.querySelector(".blog-annot-off #blog-annot-pill")).not.toBeNull();
    expect(document.documentElement.classList.contains("blog-annot-off")).toBe(false);
  });
});

describe("close()", () => {
  // Every listener on the document and the window, by the script's own calls.
  function countListeners() {
    let n = 0;
    for (const target of [document, window] as EventTarget[]) {
      const add = target.addEventListener.bind(target);
      const remove = target.removeEventListener.bind(target);
      vi.spyOn(target, "addEventListener").mockImplementation((...a: any) => {
        n++;
        (add as any)(...a);
      });
      vi.spyOn(target, "removeEventListener").mockImplementation((...a: any) => {
        n--;
        (remove as any)(...a);
      });
    }
    return () => n;
  }

  it("takes everything away, three times over, on the page and in a root", async () => {
    for (const rooted of [false, true]) {
      const live = countListeners();
      const before = document.documentElement.outerHTML;
      for (let i = 0; i < 3; i++) {
        const made = rooted ? closedRoot() : null;
        w.annotateTransport = transport();
        loadAnnotate();
        select();
        inTool("blog-annot-cancel").click();
        api().chat.open();
        await settle();
        expect(live()).toBeGreaterThan(5);
        const tool = api();
        expect(tool.close()).toEqual({ ok: true });
        expect(tool.close()).toEqual({ ok: true });
        expect(made?.root.childNodes.length ?? 0).toBe(0);
        made?.host.remove();
        w.annotateRoot = undefined;
        expect(live()).toBe(0);
        expect(w.blogAnnotate).toBeUndefined();
        expect(document.documentElement.outerHTML.replace(' class=""', "")).toBe(before.replace(' class=""', ""));
      }
      await vi.advanceTimersByTimeAsync(200_000);
      expect([fetched, reads]).toEqual([[], []]);
      vi.restoreAllMocks();
    }
  });

  it("keeps a note being typed, one not sent and a chat draft for the next opening", async () => {
    w.annotateTransport = transport();
    loadAnnotate();
    keepNote("not sent", "jumps");
    api().chat.open();
    (inTool("blog-annot-chat-text") as HTMLTextAreaElement).value = "a chat draft";
    select();
    // dictation may put words in the box with no event at all
    note().value = "being typed";
    expect(api().close()).toEqual({ ok: true });

    loadAnnotate();
    expect(waiting()).toBe("1 not sent, 1 unfinished");
    expect((inTool("blog-annot-chat-text") as HTMLTextAreaElement).value).toBe("a chat draft");
    select();
    expect(note().value).toBe("being typed");
    expect(sent).toEqual([]);
  });

  it("stays open, and says so, when the words can't be kept", () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error("full");
      },
      removeItem: () => {},
      key: () => null,
      length: 0,
    };
    w.annotateTransport = transport({ storage: full });
    loadAnnotate();
    select();
    type("only here");
    const tool = api();
    expect(tool.close().error).toContain("Not closed");
    expect(note().value).toBe("only here");
    type("");
    expect(tool.close()).toEqual({ ok: true });
  });

  it("closes once there is room again for what was refused before", () => {
    let full = true;
    const held = new Map<string, string>();
    const storage = {
      getItem: (k: string) => held.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (full) throw new Error("full");
        held.set(k, v);
      },
      removeItem: (k: string) => void held.delete(k),
      key: (i: number) => [...held.keys()][i] ?? null,
      get length() {
        return held.size;
      },
    };
    w.annotateTransport = transport({ storage });
    loadAnnotate();
    select();
    type("refused at first");
    inTool("blog-annot-cancel").click();
    expect(api().close().error).toContain("Not closed");
    full = false;
    expect(api().close()).toEqual({ ok: true });
    expect("blogAnnotate" in window).toBe(false);
    expect([...held.values()].join()).toContain("refused at first");
  });

  it("a send still on its way when it closes ends well, and is not sent twice", async () => {
    let land: (v: unknown) => void = () => {};
    sendWith = () =>
      new Promise((done) => {
        land = done;
      });
    w.annotateTransport = transport();
    loadAnnotate();
    select();
    type("slow");
    inTool("blog-annot-send-one").click();
    await settle();
    api().close();
    land({ ok: true });
    await settle();
    loadAnnotate();
    expect(waiting()).toBe("");
    expect(sent).toHaveLength(1);
  });

  it("on a page that brought the tool itself, leaves its Comments setting and notes", () => {
    localStorage.setItem("blogAnnotate", "1");
    localStorage.setItem("blogAnnotateToggleSeen", "1");
    loadAnnotate();
    select();
    type("mine");
    inTool("blog-annot-send-one").click();
    expect(api().close()).toEqual({ ok: true });
    expect(localStorage.getItem("blogAnnotate")).toBe("1");
    expect(localStorage.getItem("blogAnnotateBuffer")).toContain("mine");
    expect(document.querySelectorAll('[id^="blog-annot"]')).toHaveLength(0);
  });
});

// Source: the request that a page opened with the extension has the Talk of the blog.
describe("annotateTransport.talk", () => {
  let made: LoaderRecorder[];
  let posted: any[];
  let answer: () => unknown;
  const talk = () => ({
    open: vi.fn(async () => {
      made.push(new LoaderRecorder());
      return made[made.length - 1];
    }),
    send: vi.fn(async (body: unknown) => {
      posted.push(JSON.parse(JSON.stringify(body)));
      return answer();
    }),
  });
  const button = () => inTool("blog-annot-talk") as HTMLButtonElement;
  const box = () => inTool("blog-annot-talkbox");
  const press = (name: string) => (box().querySelector(`.bat-${name}`) as HTMLButtonElement).click();
  // FileReader answers in real time, which the fake timers do not hold: until Talk is no longer busy
  const landed = async () => {
    do {
      await new Promise((r) => setImmediate(r));
      await settle();
    } while (api().talk.state()?.stopping || button().getAttribute("data-state") === "sending");
  };

  beforeEach(() => {
    made = [];
    posted = [];
    answer = () => ({ ok: true, messages: [] });
    document.body.innerHTML =
      '<main><h2>Setup</h2><p id="account-4711">The quick brown fox.</p><img src="/u/4711-secret.png"></main>';
  });

  it("puts Talk in the bar, and opens no microphone before it is pressed", async () => {
    w.annotateTransport = transport({ talk: talk() });
    loadAnnotate();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(button().hidden).toBe(false);
    expect(button().textContent).toBe("Talk");
    expect(made).toEqual([]);
  });

  it("Stop keeps the recording, and only Send hands it over, with no id or file name of the page's", async () => {
    w.annotateTransport = transport({ talk: talk() });
    loadAnnotate();
    button().click();
    await settle();
    expect(button().getAttribute("data-state")).toBe("rec");
    for (const el of document.querySelectorAll("main p, main img"))
      el.dispatchEvent(new MouseEvent("pointermove", { bubbles: true, clientX: 5, clientY: 5 }));
    button().click();
    await landed();
    expect(made[0].closed).toBe(1);
    expect(posted).toEqual([]);
    expect(box().hidden).toBe(false);

    press("send");
    await landed();
    expect(posted).toHaveLength(1);
    expect(posted[0]).toMatchObject({
      page_url: "https://news.example/story",
      title: "A story",
      mime: "audio/webm;codecs=opus",
      targets: [
        { tag: "p", heading: "Setup", quote: "The quick brown fox." },
        { tag: "img", heading: "Setup", quote: "" },
      ],
    });
    expect(atob(posted[0].audio)).toBe("webm-bytes");
    expect(JSON.stringify(posted[0])).not.toContain("4711");
    expect(box().hidden).toBe(true);
    expect(fetched).toEqual([]);
  });

  it("a recording at its longest stops and waits; it does not send itself", async () => {
    w.annotateTransport = transport({ talk: talk() });
    loadAnnotate();
    w.annotateTransport.talk.open.mockImplementation(async () => {
      made.push(new LoaderRecorder());
      made[0].level = undefined; // no bar to draw 12 times a second for five minutes
      return made[0];
    });
    button().click();
    await vi.advanceTimersByTimeAsync(5 * 60_000 + 1000);
    await landed();
    expect(made[0].state).toBe("inactive");
    expect(posted).toEqual([]);
    expect(box().hidden).toBe(false);
  });

  it("an answer that says no keeps the recording, and the next Send has the same id", async () => {
    answer = () => ({ ok: false, error: "the chat server said no" });
    w.annotateTransport = transport({ talk: talk() });
    loadAnnotate();
    button().click();
    await settle();
    press("send");
    await landed();
    expect(box().textContent).toContain("the chat server said no");
    answer = () => ({ ok: true });
    press("send");
    await landed();
    expect(posted.map((b) => b.id)).toEqual([posted[0].id, posted[0].id]);
    expect(box().hidden).toBe(true);
  });

  it("close() leaves a recording alone and says so; once discarded the microphone is off", async () => {
    w.annotateTransport = transport({ talk: talk() });
    loadAnnotate();
    button().click();
    await settle();
    expect(api().close().error).toContain("not saved or sent yet");
    expect(made[0].state).toBe("recording");
    press("discard");
    press("discard");
    await landed();
    expect(made[0].closed).toBe(1);
    expect(posted).toEqual([]);
    expect(api().close()).toEqual({ ok: true });
  });

  it("says why there is no microphone", async () => {
    const refuses = talk();
    refuses.open.mockRejectedValue(new Error("Allow the microphone first"));
    w.annotateTransport = transport({ talk: refuses });
    loadAnnotate();
    button().click();
    await settle();
    expect(button().textContent).toBe("No mic");
    expect(button().title).toContain("Allow the microphone first");
  });
});

// Source: the request that a comment names its element, so that repeated words can be told apart.
describe("the place of a comment", () => {
  // the words of the nth element that `css` finds
  function selectIn(css: string, n: number) {
    const range = document.createRange();
    range.selectNodeContents(document.querySelectorAll(css)[n].firstChild as Text);
    const s = window.getSelection() as Selection;
    s.removeAllRanges();
    s.addRange(range);
    document.dispatchEvent(new Event("mouseup"));
    vi.advanceTimersByTime(20);
    inTool("blog-annot-btn").click();
  }
  async function send(css: string, n: number, words = "this one") {
    selectIn(css, n);
    type(words);
    inTool("blog-annot-send-one").click();
    await settle();
    return sent[sent.length - 1].text.split("\n");
  }
  const ROW = (user: string) =>
    `<tr id="user-${user}" class="c-${user}" data-user="${user}"><td title="${user}">open</td>\n<td>today</td></tr>`;

  it("tells the same words apart where all around them is the same too", async () => {
    document.body.innerHTML = `<main><table><tbody>${["ann", "bob", "cy"].map(ROW).join("\n")}</tbody></table></main>`;
    w.annotateTransport = transport();
    loadAnnotate();
    expect(await send("td:first-child", 1)).toEqual([
      '"open" — this one',
      'Place: tr:nth-of-type(2) > td:nth-of-type(1), match 2 of 3, after "open today", before "today open today"',
    ]);
    const [, last] = await send("td:first-child", 2);
    expect(last).toContain("tr:nth-of-type(3) > td:nth-of-type(1), match 3 of 3");
    expect(JSON.stringify(sent)).not.toMatch(/ann|bob|cy|user/);
  });

  it("names the nearest element that holds a selection across several", async () => {
    document.body.innerHTML = "<main><p>One.</p></main><aside><p>Two <b>bold</b> three.</p><p>Four.</p></aside>";
    w.annotateTransport = transport();
    loadAnnotate();
    const range = document.createRange();
    range.setStart(document.querySelector("aside p")?.firstChild as Text, 0);
    range.setEnd(document.querySelector("aside b")?.firstChild as Text, 4);
    vi.spyOn(window.getSelection() as Selection, "getRangeAt").mockReturnValue(range);
    const [, place] = await send("aside b", 0);
    const css = place.replace(/^Place: ([^,"]+?), .*$/, "$1");
    expect([...document.querySelectorAll(css)]).toEqual([document.querySelector("aside p")]);
  });

  it("gives way when the comment itself is as long as the chat takes", async () => {
    w.annotateTransport = transport();
    loadAnnotate();
    const lines = await send("main p", 1, "x".repeat(3960));
    expect(lines).toHaveLength(1);
  });
});
