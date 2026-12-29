// ABOUTME: Talk on a phone with a real recorder and real sound: what is recorded, heard, shown and sent, from pressing
// ABOUTME: Talk to Send. The microphone is a tone and the dictation client a stand-in: no device, no Cockpit.
import { expect as baseExpect, test } from "./base-test";

const expect = baseExpect.configure({ timeout: 20_000 });
test.use({ actionTimeout: 20_000, viewport: { width: 390, height: 844 } });

/**
 * Runs in the page before its scripts. A microphone is a tone that starts at 500 Hz and rises 400 Hz a second, so the
 * pitch at the start of a recording says how long the microphone had been open. It sways in loudness, for the sound bar.
 */
function fakeMicrophone() {
  navigator.mediaDevices.getUserMedia = async () => {
    const ctx = new AudioContext({ sinkId: { type: "none" } } as AudioContextOptions);
    await ctx.resume();
    const tone = ctx.createOscillator();
    tone.frequency.setValueAtTime(500, ctx.currentTime);
    tone.frequency.linearRampToValueAtTime(500 + 400 * 30, ctx.currentTime + 30);
    const loudness = ctx.createGain();
    loudness.gain.value = 0.2;
    const sway = ctx.createOscillator();
    sway.frequency.value = 1.7;
    const depth = ctx.createGain();
    depth.gain.value = 0.1;
    sway.connect(depth).connect(loudness.gain);
    const microphone = ctx.createMediaStreamDestination();
    tone.connect(loudness).connect(microphone);
    tone.start();
    sway.start();
    return microphone.stream;
  };
  // For a recording: seconds the microphone had been open at the earliest sound in it, and its length in seconds.
  // Not at its first sound: words that come late may catch a moment of live sound before they are played the rest.
  (window as any).listenTo = async (recording: Blob) => {
    const sound = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await recording.arrayBuffer());
    const samples = sound.getChannelData(0);
    const loud = (from: number) => samples.subarray(from, from + 480).some((v) => Math.abs(v) > 0.05);
    const openFor: number[] = [];
    for (let at = 0; at + 2400 <= samples.length; at += 480) {
      if (![0, 480, 960, 1440, 1920].every((part) => loud(at + part))) continue; // a silence in it has no pitch
      const twentieth = samples.subarray(at, at + 2400);
      const waves = twentieth.filter((v, i) => v >= 0 && twentieth[i - 1] < 0).length;
      openFor.push((waves * 20 - 500) / 400);
    }
    if (!openFor.length) throw new Error("the recording is silent");
    return { openFor: Math.min(...openFor), length: sound.duration };
  };
}

/** Served as the Cockpit's dictation client: ready a second late, it keeps what it hears and shows the words in `says`. */
function dictationClient() {
  const w = window as any;
  const says = [
    { live: "make this", last: "Make this shorter." },
    { live: "and this", last: "And this too." },
    { live: "the first half" }, // its relay stops half way
  ];
  const ready = new Promise((resolve) => setTimeout(resolve, 1000));
  let now: { box: unknown; recorder: MediaRecorder } | null = null;
  w.heard = [];
  w.TextBox = {
    prepare: () => ready,
    dictate(box: HTMLTextAreaElement, { stream, done }: { stream: MediaStream; done: (end: object) => void }) {
      const { live, last } = says.shift() as { live: string; last?: string };
      const recorder = new MediaRecorder(stream);
      const parts: Blob[] = [];
      recorder.ondataavailable = (e) => {
        parts.push(e.data);
        box.value = box.value || live;
        if (!last) w.TextBox.stop();
      };
      recorder.onstop = () => {
        w.heard.push(new Blob(parts));
        box.value = last || live;
        done({ whole: !!last });
      };
      recorder.start(200);
      now = { box, recorder };
      return true;
    },
    dictating: (box: unknown) => now?.box === box,
    stop() {
      now?.recorder.stop();
      now = null;
    },
  };
}

test("Talk records from the press on, shows the words, and sends both", async ({ page }) => {
  test.setTimeout(120_000);
  const sent: any[] = [];
  let client = "";
  // On localhost the tool takes https://localhost for the Cockpit.
  await page.route(
    (url) => url.protocol === "https:",
    (route) => {
      const { origin, pathname } = new URL(route.request().url());
      const headers = { "access-control-allow-origin": "*" };
      if (origin === "https://localhost" && pathname === "/point-review") {
        sent.push(route.request().postDataJSON());
        return route.fulfill({ headers, json: { ok: true, text_used: true } });
      }
      if (origin === "https://localhost" && pathname === "/assets/textbox.js" && client)
        return route.fulfill({ headers, contentType: "text/javascript", body: client });
      return route.abort();
    },
  );
  await page.addInitScript(fakeMicrophone);

  const startTalk = async () => {
    await page.locator("#blog-annot-more").click();
    await page.locator("#blog-annot-talk").click();
  };
  const box = page.locator("#blog-annot-talkbox");
  const words = page.getByLabel("Your words");
  const status = box.getByRole("status");
  const press = (name: string) => box.getByRole("button", { name, exact: true }).click();
  const loudness = () => box.locator(".bat-level i").evaluate((bar) => Number.parseInt(bar.style.width) || 0);
  const expectBarToMove = async () => {
    const before = await loudness();
    await expect.poll(async () => (await loudness()) || before, { intervals: [100] }).not.toBe(before);
  };
  const recording = (audio: string): Promise<{ openFor: number; length: number }> =>
    page.evaluate(
      async (base64) => (window as any).listenTo(await (await fetch(`data:audio/webm;base64,${base64}`)).blob()),
      audio,
    );
  const heard = (n: number): Promise<{ openFor: number; length: number }> =>
    page.evaluate((i) => (window as any).listenTo((window as any).heard[i]), n);

  await test.step("without a dictation client it says so, and sends the recording alone", async () => {
    await page.goto("/eulogy?annotate=1", { waitUntil: "domcontentloaded" });
    await startTalk();
    await expect(status).toContainText("The words can't show up live here");
    await expect(words).toBeHidden();
    await expectBarToMove();
    await press("Stop and send");
    await expect(box).toBeHidden();
    expect(sent).toHaveLength(1);
    expect(sent[0]).not.toHaveProperty("text");
    expect((await recording(sent[0].audio)).openFor).toBeLessThan(0.4);
  });

  await test.step("the box takes the bar's place in the lower half of the screen, and words come live", async () => {
    client = `(${dictationClient})()`;
    await startTalk();
    await expect(box).toBeVisible();
    await expect(page.locator("#blog-annot-pill")).toBeHidden();
    const { left, right, top, bottom } = await box.evaluate((el) => el.getBoundingClientRect().toJSON());
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(390);
    expect(top).toBeGreaterThanOrEqual(422);
    expect(bottom).toBeLessThanOrEqual(844);
    await expectBarToMove();
    await expect(words).toHaveValue("make this");
  });

  await test.step("Send + next sends them, empties the box and hears the next words", async () => {
    await press("Send + next");
    await expect(words).toHaveValue("and this");
    await expectBarToMove();
    await expect.poll(() => sent.length).toBe(2);
    expect(sent[1].text).toBe("Make this shorter.");
  });

  await test.step("the recording starts with the microphone, and words that come later hear all of it", async () => {
    expect((await recording(sent[1].audio)).openFor).toBeLessThan(0.4);
    expect((await heard(0)).openFor).toBeLessThan(0.4);
    expect(sent[1]).not.toHaveProperty("text_whole");
  });

  await test.step("the buttons fit a 320 px screen, also while asking to discard", async () => {
    await page.setViewportSize({ width: 320, height: 844 });
    const expectOneRow = async (names: string[]) => {
      const row = await box.locator(".bat-row button").evaluateAll((buttons) =>
        buttons.map((b) => {
          const { top, left, right, height } = b.getBoundingClientRect();
          const cut = b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight;
          return { name: b.textContent, top, height, inside: left >= 0 && right <= 320, cut };
        }),
      );
      expect(row).toEqual(names.map((name) => ({ name, top: row[0].top, height: 44, inside: true, cut: false })));
    };
    await expectOneRow(["Discard", "Stop and send", "Send + next"]);
    await press("Discard");
    await expectOneRow(["Really discard?", "Stop and send", "Send + next"]);
  });

  await test.step("Stop shows the final words and sends nothing yet", async () => {
    await page.getByText("Wearing a silly hat").hover({ position: { x: 5, y: 5 } });
    await press("Stop");
    await expect(status).toHaveText("Fix anything, then Send.");
    await expect(words).toHaveValue("And this too.");
    expect(sent).toHaveLength(2);
  });

  await test.step("Send sends the words as edited, what was pointed at, and what the same microphone heard", async () => {
    await words.fill("Make the title shorter.");
    await press("Send");
    await expect(box).toBeHidden();
    expect(sent).toHaveLength(3);
    expect(sent[2].text).toBe("Make the title shorter.");
    expect(sent[2].audio.length).toBeGreaterThan(500);
    expect(sent[2].targets).toContainEqual(
      expect.objectContaining({ tag: "p", quote: expect.stringMatching(/^Wearing a silly hat/) }),
    );
    expect((await recording(sent[2].audio)).openFor).toBeGreaterThan(1);
  });

  await test.step("live words that stop half way are said to, and go with the whole recording, marked as a part", async () => {
    await startTalk();
    await expect(status).toContainText("The live words stopped");
    await expectBarToMove();
    await press("Stop and send");
    await expect(box).toBeHidden();
    expect(sent).toHaveLength(4);
    expect(sent[3]).toMatchObject({ text: "the first half", text_whole: false });
    const all = await recording(sent[3].audio);
    expect(all.openFor).toBeLessThan(0.4);
    expect(all.length).toBeGreaterThan((await heard(2)).length);
  });
});
