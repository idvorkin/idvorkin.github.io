// ABOUTME: Talk while pointing (assets/js/annotate.js, Cockpit story 317): the mic and the pointer trace on one
// ABOUTME: clock, posted once to /point-review; nothing listens until Talk, and Comments off stops the mic unsent.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadAnnotate } from "./load-annotate";

const TAILNET = "box.example-tail.ts.net";
const COCKPIT = `https://${TAILNET}`;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

type Call = { url: string; init?: RequestInit };

function stubFetch(handler: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return handler(url, init);
    }),
  );
  return calls;
}

// A recorder the test drives: start() fires onstart with an event on the
// page's own event clock; stop() hands over one chunk and fires onstop.
class FakeRecorder {
  static made: FakeRecorder[] = [];
  static isTypeSupported = (t: string) => t.startsWith("audio/webm");
  state = "inactive";
  mimeType: string;
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstart: ((e: Event) => void) | null = null;
  onstop: (() => void) | null = null;
  constructor(
    public stream: FakeStream,
    opts?: { mimeType?: string },
  ) {
    this.mimeType = opts?.mimeType || "";
    FakeRecorder.made.push(this);
  }
  start() {
    this.state = "recording";
    this.onstart?.(new Event("start"));
  }
  stop() {
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["webm-bytes"], { type: this.mimeType }) });
    this.onstop?.();
  }
}

class FakeStream {
  stopped = 0;
  getTracks() {
    return [{ stop: () => this.stopped++ }];
  }
}

const api = () => (window as any).blogAnnotate;
const byId = (id: string) => document.getElementById(id) as HTMLElement;
const talkBtn = () => document.getElementById("blog-annot-talk") as HTMLButtonElement;
const posts = (calls: Call[]) => calls.filter((c) => c.url.endsWith("/point-review"));

function boot(hostname = TAILNET) {
  window.location.hostname = hostname;
  window.location.port = "";
  window.location.pathname = "/foo";
  document.body.innerHTML =
    '<div id="blog-annot-meta" data-permalink="/foo" data-title="Foo" data-site-url="https://blog.example" data-source-path="_d/foo.md" hidden></div>' +
    '<div id="content-holder"><h2 id="setup">Setup</h2><p id="fox">The quick brown fox.</p>' +
    '<img id="chart" alt="accuracy chart" src="/a.png"><p>Off <span id="deep">deep inside</span> here.</p></div>';
  localStorage.setItem("blogAnnotate", "1");
  loadAnnotate();
}

function point(id: string, type = "pointermove", pointerType = "mouse", extra: Record<string, unknown> = {}) {
  const el = byId(id);
  const e = new MouseEvent(type, { bubbles: true, clientX: 10, clientY: 20, ...extra });
  Object.defineProperty(e, "pointerType", { value: pointerType });
  el.dispatchEvent(e);
}

// FileReader and fetch settle on later macrotasks: wait until the button
// leaves "sending" (or a few turns pass, for paths that send nothing).
async function flush() {
  for (let i = 0; i < 50; i++) {
    await new Promise((r) => setTimeout(r, 2));
    const state = document.getElementById("blog-annot-talk")?.getAttribute("data-state");
    if (i > 3 && state !== "sending") return;
  }
}

describe("Talk while pointing", () => {
  let stream: FakeStream;
  let getUserMedia: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    FakeRecorder.made = [];
    stream = new FakeStream();
    getUserMedia = vi.fn(async () => stream);
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    api()?.close();
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.classList.remove("blog-annot-off");
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    window.location.hostname = "localhost";
    window.location.pathname = "/";
  });

  it("is a button, with no mic and no request until pressed", async () => {
    const calls = stubFetch(() => json({ state: "idle" }));
    boot();
    expect(talkBtn().hidden).toBe(false);
    expect(talkBtn().textContent).toBe("Talk");
    point("fox");
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(posts(calls)).toHaveLength(0);
  });

  it("is hidden with no Cockpit", () => {
    stubFetch(() => json({ state: "idle" }));
    boot("blog.example"); // off the tailnet, nothing saved
    expect(talkBtn().hidden).toBe(true);
  });

  it("is hidden where the browser cannot record", () => {
    stubFetch(() => json({ state: "idle" }));
    vi.stubGlobal("MediaRecorder", undefined);
    boot();
    expect(talkBtn().hidden).toBe(true);
  });

  it("records what is pointed at on the recorder's clock and posts it once with the audio", async () => {
    const calls = stubFetch((url) =>
      url.endsWith("/point-review") ? json({ ok: true, thread: "t-1", segments: 2 }) : json({ state: "idle" }),
    );
    vi.useFakeTimers({ toFake: ["performance"] }); // the events' clock
    boot();
    vi.advanceTimersByTime(1000); // the page is open for a while first: the trace counts from the recorder's start
    await api().talk.start();
    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(talkBtn().getAttribute("data-state")).toBe("rec");
    vi.advanceTimersByTime(100);
    point("fox", "pointermove", "pen");
    expect(byId("fox").classList.contains("blog-annot-pointing")).toBe(true);
    vi.advanceTimersByTime(100);
    point("fox", "pointermove", "pen"); // same block, same word, within TALK_MOVE_MS: dropped
    vi.advanceTimersByTime(100);
    point("chart", "pointerdown", "pen", { buttons: 1 });
    vi.advanceTimersByTime(100);
    point("deep", "pointermove", "touch");
    talkBtn().click(); // Stop
    await flush();
    expect(stream.stopped).toBe(1);
    expect(document.querySelector(".blog-annot-pointing")).toBeNull();

    const sent = posts(calls);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe(`${COCKPIT}/point-review`);
    const body = JSON.parse(String(sent[0].init?.body));
    expect(body).toMatchObject({
      page_url: expect.stringMatching(/\/foo$/),
      permalink: "https://blog.example/foo",
      title: "Foo",
      source_repo: "idvorkin/idvorkin.github.io",
      source_path: "_d/foo.md",
      mime: "audio/webm;codecs=opus",
    });
    expect(body.id).toMatch(/^pt-[A-Za-z0-9_-]{8,60}$/);
    expect(atob(body.audio)).toBe("webm-bytes");
    expect(body.targets).toEqual([
      { tag: "p", heading: "Setup", quote: "The quick brown fox.", id: "fox" },
      { tag: "img", heading: "Setup", quote: "accuracy chart", id: "chart" },
      { tag: "p", heading: "Setup", quote: "Off deep inside here." },
    ]);
    // pen hover (no buttons) is "hover"; a pen down on the image is "down"
    expect(body.trace.map((s: any) => [s.k, s.p, s.i])).toEqual([
      ["hover", "pen", 0],
      ["down", "pen", 1],
      ["move", "touch", 2],
    ]);
    expect(body.trace.map((s: any) => s.t)).toEqual([100, 300, 400]);
    expect(talkBtn().textContent).toBe("✓ Sent");
    expect(byId("blog-annot-report").textContent).toBe("✓ Sent"); // its button is in the closed menu
  });

  it("records the word under the point, from the caret at that point", async () => {
    const calls = stubFetch((url) => (url.endsWith("/point-review") ? json({ ok: true }) : json({ state: "idle" })));
    boot();
    const text = byId("fox").firstChild as Text; // "The quick brown fox."
    (document as any).caretRangeFromPoint = () => ({ startContainer: text, startOffset: 12 });
    try {
      await api().talk.start();
      point("fox");
      talkBtn().click();
      await flush();
    } finally {
      (document as any).caretRangeFromPoint = undefined;
    }
    const body = JSON.parse(String(posts(calls)[0].init?.body));
    expect(body.trace[0]).toMatchObject({ i: 0, w: "brown", x: 10, y: 20 });
  });

  it("a touch scroll is not pointing: after the browser cancels the touch, scrolling resolves nothing", async () => {
    const calls = stubFetch((url) => (url.endsWith("/point-review") ? json({ ok: true }) : json({ state: "idle" })));
    boot();
    const under = vi.spyOn(document, "elementFromPoint").mockReturnValue(byId("chart"));
    try {
      await api().talk.start();
      point("fox", "pointerdown", "touch");
      point("fox", "pointercancel", "touch");
      for (let n = 0; n < 5; n++) window.dispatchEvent(new Event("scroll"));
      expect(byId("fox").classList.contains("blog-annot-pointing")).toBe(true);
      talkBtn().click();
      await flush();
    } finally {
      under.mockRestore();
    }
    const body = JSON.parse(String(posts(calls)[0].init?.body));
    expect(body.trace.map((s: any) => [s.k, s.i])).toEqual([["down", 0]]);
  });

  it("a mouse left still re-resolves on scroll", async () => {
    const calls = stubFetch((url) => (url.endsWith("/point-review") ? json({ ok: true }) : json({ state: "idle" })));
    boot();
    const under = vi.spyOn(document, "elementFromPoint").mockReturnValue(byId("chart"));
    try {
      await api().talk.start();
      point("fox", "pointermove", "mouse");
      window.dispatchEvent(new Event("scroll"));
      talkBtn().click();
      await flush();
    } finally {
      under.mockRestore();
    }
    const body = JSON.parse(String(posts(calls)[0].init?.body));
    expect(body.trace.slice(0, 2).map((s: any) => [s.k, s.i])).toEqual([
      ["move", 0],
      ["scroll", 1],
    ]);
  });

  it("listens to nothing once stopped", async () => {
    stubFetch(() => json({ ok: true }));
    boot();
    await api().talk.start();
    talkBtn().click();
    await flush();
    const before = FakeRecorder.made.length;
    point("fox");
    expect(FakeRecorder.made.length).toBe(before);
    expect(document.querySelector(".blog-annot-pointing")).toBeNull();
    expect(api().talk.state()).toBeNull();
  });

  it("turning Comments off mid-recording stops the mic and sends nothing", async () => {
    const calls = stubFetch(() => json({ ok: true }));
    boot();
    await api().talk.start();
    point("fox");
    api().set(false);
    await flush();
    expect(stream.stopped).toBe(1);
    expect(posts(calls)).toHaveLength(0);
    expect(document.querySelector(".blog-annot-pointing")).toBeNull();
  });

  it("keeps a failed recording for Retry, with the same id", async () => {
    let up = false;
    const calls = stubFetch((url) => {
      if (!url.endsWith("/point-review")) return json({ state: "idle" });
      return up ? json({ ok: true }) : json({ ok: false, error: "deepgram: down; groq: down" }, 502);
    });
    boot();
    await api().talk.start();
    point("fox");
    talkBtn().click();
    await flush();
    expect(talkBtn().getAttribute("data-state")).toBe("retry");
    expect(talkBtn().title).toContain("groq: down");
    up = true;
    talkBtn().click(); // Retry, not a new recording
    await flush();
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    const sent = posts(calls).map((c) => JSON.parse(String(c.init?.body)).id);
    expect(sent).toHaveLength(2);
    expect(sent[0]).toBe(sent[1]);
    expect(talkBtn().getAttribute("data-state")).toBe("idle");
  });

  it("a mic refusal says so and records nothing", async () => {
    getUserMedia.mockRejectedValueOnce(new Error("Permission denied"));
    const calls = stubFetch(() => json({ state: "idle" }));
    boot();
    await api().talk.start();
    expect(talkBtn().textContent).toBe("No mic");
    expect(talkBtn().title).toContain("Permission denied");
    expect(byId("blog-annot-report").textContent).toBe("Mic not available: Permission denied");
    expect(api().talk.state()).toBeNull();
    expect(posts(calls)).toHaveLength(0);
  });
});

// A stand-in for the Cockpit's TextBox.dictate: the test says the words.
class FakeWords {
  own: any = null;
  field: HTMLTextAreaElement | null = null;
  tail = "";
  drops = false; // its relay fails to hand over the last words
  prepare = vi.fn(async (_ctx: unknown) => {});
  dictate = (field: HTMLTextAreaElement, own: any) => {
    this.field = field;
    this.own = own;
    return true;
  };
  dictating = (f: unknown) => (this.own && this.field === f ? {} : null);
  hear(text: string) {
    (this.field as HTMLTextAreaElement).value = text;
  }
  end(whole: boolean) {
    const own = this.own;
    this.own = null;
    own.done({ note: "", whole });
  }
  stop = () => {
    if (this.tail) this.hear(this.tail);
    this.end(!this.drops);
  };
}

class FakeLine {
  delayTime = { value: 0 };
  gain = { value: 1 }; // of the microphone into it
  stream = new FakeStream();
  connect() {}
  disconnect() {}
}

class FakeAudio {
  static level = 0;
  static lines: FakeLine[] = [];
  state = "running";
  closed = 0;
  // The delay line, what feeds it and the stream that comes out of it, as one.
  createGain() {
    FakeAudio.lines.push(new FakeLine());
    return FakeAudio.lines[FakeAudio.lines.length - 1];
  }
  createDelay() {
    return FakeAudio.lines[FakeAudio.lines.length - 1];
  }
  createMediaStreamDestination() {
    return FakeAudio.lines[FakeAudio.lines.length - 1];
  }
  createAnalyser() {
    return { fftSize: 0, getFloatTimeDomainData: (b: Float32Array) => b.fill(FakeAudio.level) };
  }
  createMediaStreamSource() {
    return { connect: () => {}, disconnect: () => {} };
  }
  close() {
    this.closed++;
  }
}

describe("Talk with live words", () => {
  let words: FakeWords;
  let stream: FakeStream;
  let calls: Call[];
  let answer: () => Response;
  const box = () => byId("blog-annot-talkbox");
  const text = () => byId("blog-annot-talk-text") as HTMLTextAreaElement;
  const part = (name: string) => box().querySelector(`.bat-${name}`) as HTMLButtonElement;
  const bodies = () => posts(calls).map((c) => JSON.parse(String(c.init?.body)));
  // Every Talk after a page's first: the client is loaded, so it is ready to
  // listen before the microphone opens.
  const micAfterWords = async () => {
    for (let n = 0; n < 20; n++) await null;
    return stream;
  };

  beforeEach(() => {
    localStorage.clear();
    FakeAudio.level = 0;
    FakeAudio.lines = [];
    FakeRecorder.made = [];
    words = new FakeWords();
    stream = new FakeStream();
    answer = () => json({ ok: true, text_used: true });
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    vi.stubGlobal("AudioContext", FakeAudio);
    vi.stubGlobal("TextBox", words);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn(micAfterWords) },
    });
    calls = stubFetch((url) => (url.endsWith("/point-review") ? answer() : json({ state: "idle" })));
    boot();
  });

  afterEach(() => {
    vi.useRealTimers();
    api()?.close();
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.classList.remove("blog-annot-off");
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    window.location.hostname = "localhost";
    window.location.pathname = "/";
  });

  // Asked for 2026-12-28: the wait between pressing Talk and the recording was
  // long, so nothing but the microphone holds it up.
  describe("before the words can listen", () => {
    let ready: () => void;
    const joined = async () => {
      ready();
      for (let n = 0; n < 20; n++) await null;
    };
    beforeEach(async () => {
      vi.useFakeTimers();
      words.prepare = vi.fn(
        () =>
          new Promise<void>((done) => {
            ready = done;
          }),
      );
      await api().talk.start();
    });

    it("it records from the moment the microphone opens", () => {
      expect(FakeRecorder.made.map((r) => r.state)).toEqual(["recording"]);
      expect(words.own).toBeNull();
      expect(box().hidden).toBe(false);
      expect(part("said").textContent).toContain("Listening");
      expect(text().hidden).toBe(false);
      expect(text().readOnly).toBe(true); // nothing typed would be sent
    });

    it("the words hear what was said before they came, and all of the end", async () => {
      vi.advanceTimersByTime(700);
      await joined();
      const line = FakeAudio.lines[0];
      expect(words.own.stream).toBe(line.stream);
      expect(line.delayTime.value).toBeGreaterThanOrEqual(0.7);
      expect(line.delayTime.value).toBeLessThan(1);
      expect(text().readOnly).toBe(false);
      words.hear("One two");
      words.tail = "One two three";
      part("send").click();
      expect(line.gain.value).toBe(0); // nothing said after Stop
      await vi.advanceTimersByTimeAsync(650);
      expect(words.own).not.toBeNull(); // the last 0.7 s is still being played
      expect(bodies()).toHaveLength(0);
      await vi.waitFor(() => expect(posts(calls)).toHaveLength(1));
      expect(bodies().map((b) => [b.text, b.text_whole])).toEqual([["One two three", undefined]]);
    });

    it("words that come too late to hear it all are never called whole", async () => {
      vi.advanceTimersByTime(3000);
      expect(part("said").textContent).toContain("The live words are late");
      await joined();
      expect(words.own.stream).toBe(stream);
      expect(part("said").textContent).toContain("only in the recording");
      words.hear("The second half");
      vi.useRealTimers();
      part("stop").click();
      await flush();
      expect(part("said").textContent).toContain("Some of what you said isn't here");
      part("send").click();
      await flush();
      expect(bodies()[0]).toMatchObject({ text: "The second half", text_whole: false });
      expect(atob(bodies()[0].audio)).toBe("webm-bytes");
    });

    it("Stop keeps the recording for Send, and words that come after it open nothing", async () => {
      vi.useRealTimers();
      part("stop").click();
      await flush();
      await joined();
      expect(words.own).toBeNull();
      expect(stream.stopped).toBe(1);
      expect(posts(calls)).toHaveLength(0);
      expect(part("said").textContent).toBe("Recorded, not sent.");
      part("send").click();
      await flush();
      expect(bodies()).toHaveLength(1);
      expect(bodies()[0].text).toBeUndefined();
      expect(atob(bodies()[0].audio)).toBe("webm-bytes");
    });
  });

  it("shows the words as they come, and sends them only on Send, as edited", async () => {
    expect(box().hidden).toBe(true);
    await api().talk.start();
    expect(box().hidden).toBe(false);
    expect(words.own.stream).toBe(stream); // one microphone, the recording's
    expect(words.prepare).toHaveBeenCalledWith(words.own.ctx); // listening before it says so
    words.hear("Make this bigg");
    expect(text().value).toBe("Make this bigg");
    point("fox", "pointerdown", "touch");
    words.tail = "Make this bigger";
    part("stop").click();
    await flush();
    expect(stream.stopped).toBe(1);
    expect(posts(calls)).toHaveLength(0);
    expect(part("said").textContent).toBe("Fix anything, then Send.");
    text().value = "Make this smaller";
    part("send").click();
    await flush();
    expect(bodies()).toHaveLength(1);
    expect(bodies()[0]).toMatchObject({ text: "Make this smaller", targets: [{ id: "fox" }] });
    expect(bodies()[0].text_whole).toBeUndefined();
    expect(atob(bodies()[0].audio)).toBe("webm-bytes");
    expect(box().hidden).toBe(true);
  });

  it("Send while talking waits for the last words", async () => {
    await api().talk.start();
    words.hear("Cut");
    words.tail = "Cut this table";
    part("send").click();
    await flush();
    expect(bodies().map((b) => b.text)).toEqual(["Cut this table"]);
  });

  it("Send + next sends, and listens again on the same microphone", async () => {
    await api().talk.start();
    words.hear("One");
    words.tail = "One done";
    point("fox");
    part("next").click();
    await vi.waitFor(() => expect(FakeRecorder.made).toHaveLength(2));
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1);
    expect(stream.stopped).toBe(0);
    expect(box().hidden).toBe(false);
    expect(text().value).toBe("");
    expect(part("said").textContent).toContain("Listening");
    words.tail = "Two done";
    point("chart");
    part("send").click();
    await flush();
    expect(stream.stopped).toBe(1);
    expect(bodies()).toMatchObject([
      { text: "One done", targets: [{ id: "fox" }] },
      { text: "Two done", targets: [{ id: "chart" }] },
    ]);
    expect(bodies()[0].id).not.toBe(bodies()[1].id);
    expect(box().hidden).toBe(true);
  });

  it("Send + next after a look at the words sends the edit and starts another", async () => {
    await api().talk.start();
    words.hear("Make this bigg");
    part("stop").click();
    await flush();
    text().value = "Make this bigger";
    part("next").click();
    await vi.waitFor(() => expect(FakeRecorder.made).toHaveLength(2));
    expect(bodies().map((b) => b.text)).toEqual(["Make this bigger"]);
    expect(talkBtn().getAttribute("data-state")).toBe("rec");
  });

  it("one that fails behind the next comes back when the next has gone", async () => {
    answer = () => json({ ok: false, error: "down" }, 502);
    await api().talk.start();
    words.hear("First");
    part("next").click();
    await vi.waitFor(() => expect(part("said").textContent).toContain("wasn't sent"));
    expect(FakeRecorder.made).toHaveLength(2);
    const leaving = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);
    answer = () => json({ ok: true, text_used: true });
    words.hear("Second");
    part("send").click();
    await vi.waitFor(() => expect(text().value).toBe("First"));
    expect(box().hidden).toBe(false);
    expect(part("said").textContent).toContain("Not sent (down)");
    part("send").click();
    await flush();
    expect(bodies().map((b) => b.text)).toEqual(["First", "Second", "First"]);
    expect(bodies()[2].id).toBe(bodies()[0].id);
    expect(box().hidden).toBe(true);
  });

  it("Comments off right after Send + next turns the mic off and keeps the words", async () => {
    await api().talk.start();
    words.hear("Wait");
    part("next").click();
    api().set(false);
    await flush();
    expect(stream.stopped).toBeGreaterThan(0);
    expect(FakeRecorder.made).toHaveLength(1);
    expect(posts(calls)).toHaveLength(0);
    api().set(true);
    expect(text().value).toBe("Wait");
  });

  it("the bar moves with the sound, and silence is said", async () => {
    vi.useFakeTimers();
    await api().talk.start();
    const bar = part("level").firstElementChild as HTMLElement;
    vi.advanceTimersByTime(3500);
    expect(bar.style.width).toBe("0%");
    expect(part("said").textContent).toContain("No sound yet");
    FakeAudio.level = 0.1;
    vi.advanceTimersByTime(100);
    expect(bar.style.width).toBe("42%");
    expect(part("said").textContent).toContain("Listening");
  });

  it("live words that never come leave the recording, sent on Stop", async () => {
    await api().talk.start();
    words.end(false);
    expect(text().hidden).toBe(true);
    expect(part("said").textContent).toContain("can't show up live");
    expect(stream.stopped).toBe(0); // still recording
    part("send").click();
    await flush();
    expect(bodies()).toHaveLength(1);
    expect(bodies()[0].text).toBeUndefined();
    expect(atob(bodies()[0].audio)).toBe("webm-bytes");
  });

  it("live words that stop half way are said to be, and never pass for all of it", async () => {
    await api().talk.start();
    words.hear("The first half");
    words.end(false);
    expect(part("said").textContent).toContain("The live words stopped");
    expect(stream.stopped).toBe(0);
    part("stop").click();
    await flush();
    expect(posts(calls)).toHaveLength(0);
    part("send").click();
    await flush();
    expect(bodies()[0]).toMatchObject({ text: "The first half", text_whole: false });
  });

  it("a lost ending is not passed off as whole either", async () => {
    await api().talk.start();
    words.hear("Most of");
    words.drops = true;
    part("send").click();
    await flush();
    expect(bodies()[0]).toMatchObject({ text: "Most of", text_whole: false });
  });

  it("a failed send keeps the words and the recording, with the same id", async () => {
    answer = () => json({ ok: false, error: "down" }, 502);
    await api().talk.start();
    words.hear("Keep me");
    part("send").click();
    await flush();
    expect(box().hidden).toBe(false);
    expect(text().value).toBe("Keep me");
    expect(part("said").textContent).toContain("Not sent (down)");
    answer = () => json({ ok: true, text_used: true });
    part("send").click();
    await flush();
    expect(bodies()).toHaveLength(2);
    expect(bodies()[0].id).toBe(bodies()[1].id);
    expect(box().hidden).toBe(true);
  });

  it("Comments off stops the mic, sends nothing, and the words are there when they come back", async () => {
    await api().talk.start();
    words.hear("Not lost");
    api().set(false);
    await flush();
    expect(stream.stopped).toBe(1);
    expect(words.own).toBeNull();
    expect(posts(calls)).toHaveLength(0);
    api().set(true);
    expect(box().hidden).toBe(false);
    expect(text().value).toBe("Not lost");
    part("send").click();
    await flush();
    expect(bodies()[0].text).toBe("Not lost");
  });

  it("Discard asks once, then stops the mic and forgets it", async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); // the second press comes in time, however busy the computer
    await api().talk.start();
    words.hear("Never mind");
    part("discard").click();
    expect(part("discard").textContent).toBe("Really discard?");
    expect(stream.stopped).toBe(0);
    part("discard").click();
    await flush();
    expect(stream.stopped).toBe(1);
    expect(box().hidden).toBe(true);
    expect(posts(calls)).toHaveLength(0);
    expect(talkBtn().textContent).toBe("Talk");
  });

  it("a box emptied by hand does not send the words deleted from it", async () => {
    await api().talk.start();
    words.hear("Oops");
    part("stop").click();
    await flush();
    text().value = "";
    text().dispatchEvent(new Event("input"));
    expect(part("send").disabled).toBe(true);
  });

  it("says so when an older Cockpit took the recording and not the edits", async () => {
    answer = () => json({ ok: true });
    await api().talk.start();
    words.hear("Hello");
    part("send").click();
    await flush();
    expect(talkBtn().textContent).toBe("✓ Sent, without edits");
  });
});

describe("where the dictation code may come from", () => {
  let asked: string[];
  beforeEach(() => {
    localStorage.clear();
    asked = [];
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    vi.stubGlobal("AudioContext", FakeAudio);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: vi.fn(async () => new FakeStream()) },
    });
    stubFetch(() => json({ ok: true }));
    const add = document.head.appendChild.bind(document.head);
    vi.spyOn(document.head, "appendChild").mockImplementation((n: any) => {
      if (n.tagName !== "SCRIPT") return add(n);
      asked.push(n.src);
      setTimeout(() => n.onerror?.(new Event("error")), 0);
      return n;
    });
  });
  afterEach(() => {
    api()?.close();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    document.head.innerHTML = "";
    document.body.innerHTML = "";
    window.location.hostname = "localhost";
    window.location.pathname = "/";
  });

  it("the page's own host, and only once Talk is pressed", async () => {
    boot();
    expect(asked).toEqual([]);
    await api().talk.start();
    expect(asked).toEqual([`${COCKPIT}/assets/textbox.js`]);
  });

  it("never a saved address that is not the published Cockpit", async () => {
    localStorage.setItem("blogLarryCockpit", "https://other.example-tail.ts.net");
    boot("blog.example");
    expect(talkBtn().hidden).toBe(false);
    await api().talk.start();
    expect(asked).toEqual([]);
    expect(api().talk.state()).not.toBeNull(); // it records all the same
  });
});

describe("pointTrace", () => {
  afterEach(() => {
    api()?.close();
    document.body.innerHTML = "";
  });

  it("dedupes targets, ignores the tool's own UI, and keeps a word change", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ state: "idle" })),
    );
    boot();
    const tr = api().pointTrace();
    const fox = document.getElementById("fox");
    tr.add("move", "mouse", 1, 2, 0, fox, "quick");
    tr.add("move", "mouse", 1, 2, 10, fox, "quick"); // dropped
    tr.add("move", "mouse", 5, 2, 20, fox, "fox"); // new word: kept
    tr.add("move", "mouse", 5, 2, 400, fox, "fox"); // after TALK_MOVE_MS: kept
    tr.add("move", "mouse", 9, 9, 500, document.getElementById("blog-annot-pill"), "");
    expect(tr.targets).toHaveLength(1);
    expect(tr.samples.map((s: any) => [s.t, s.i, s.w])).toEqual([
      [0, 0, "quick"],
      [20, 0, "fox"],
      [400, 0, "fox"],
      [500, null, ""],
    ]);
    vi.unstubAllGlobals();
  });

  it("a burst of scrolls over one block is one sample, so the cap is not spent on scrolling", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ state: "idle" })),
    );
    boot();
    const tr = api().pointTrace();
    for (let n = 0; n < 100; n++) tr.add("scroll", "mouse", 5, 5, n * 2, byId("fox"), "");
    expect(tr.samples).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it("takes a text-holding div when no block holds it, never the body", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ state: "idle" })),
    );
    boot();
    byId("content-holder").insertAdjacentHTML(
      "beforeend",
      '<div class="card"><b id="b">Card</b> text</div><div id="empty"><span id="s"></span></div>',
    );
    const tr = api().pointTrace();
    tr.add("down", "touch", 1, 1, 0, document.getElementById("b"), "");
    tr.add("down", "touch", 1, 1, 10, document.getElementById("s"), "");
    expect(tr.targets).toEqual([{ tag: "div", heading: "Setup", quote: "Card text" }]);
    expect(tr.samples.map((x: any) => x.i)).toEqual([0, null]);
    vi.unstubAllGlobals();
  });

  it("names a heading without a heading above it", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ state: "idle" })),
    );
    boot();
    expect(api().talkDescribe(document.getElementById("setup"))).toEqual({
      tag: "h2",
      heading: "",
      quote: "Setup",
      id: "setup",
    });
    vi.unstubAllGlobals();
  });
});
