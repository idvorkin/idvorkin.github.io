// ABOUTME: Real-browser check of Talk at phone width, with Chromium's fake microphone (a beep): the box opens in the
// ABOUTME: pill's place, the bar moves, words land as they come, and an edited send carries text, audio and pointing.

import { readFileSync } from "node:fs";
import { type Page, expect as baseExpect, test } from "./base-test";

const expect = baseExpect.configure({ timeout: 20_000 });

test.describe.configure({ timeout: 90_000 }); // a phone-width page and a real recorder on a busy box

test.use({
  viewport: { width: 390, height: 844 },
  actionTimeout: 20_000,
  permissions: ["microphone"],
  launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
});

// The Cockpit's dictation client: the real one when TEXTBOX_JS names it, else a stand-in that opens the same relay.
const CLIENT = process.env.TEXTBOX_JS
  ? readFileSync(process.env.TEXTBOX_JS, "utf8")
  : `(() => {
  let own, box, ws;
  const end = (whole) => { const o = own; own = null; ws.onclose = null; ws.close(); o.done({ note: "", whole }); };
  window.TextBox = {
    dictating: (f) => (own && f === box ? {} : null),
    prepare: async () => {},
    stop: () => ws.send('{"type":"stt_stop"}'),
    dictate: (f, o) => {
      own = o; box = f; ws = new WebSocket("wss://localhost/bridge");
      ws.onopen = () => ws.send('{"type":"stt_start"}');
      ws.onclose = () => own && end(false);
      ws.onmessage = (e) => {
        const d = JSON.parse(e.data);
        if (d.type === "stt_partial" || d.type === "stt_final") f.value = d.text;
        if (d.type === "stt_closed") end(true);
      };
      return true;
    },
  };
})();`;

type Sent = { text?: string; text_whole?: boolean; audio: string; trace: unknown[]; targets: { quote: string }[] };

async function cockpit(page: Page, relay: "up" | "drops" | "none") {
  const sent: Sent[] = [];
  const cors = { "Access-Control-Allow-Origin": "*" };
  await page.route("https://localhost/**", (r) => r.fulfill({ status: 503, headers: cors, body: "" }));
  await page.route("https://localhost/assets/textbox.js", (r) =>
    relay === "none" ? r.abort() : r.fulfill({ contentType: "text/javascript", headers: cors, body: CLIENT }),
  );
  await page.route("https://localhost/point-review", (r) => {
    if (r.request().method() === "OPTIONS")
      return r.fulfill({ status: 204, headers: { ...cors, "Access-Control-Allow-Headers": "Content-Type" } });
    sent.push(r.request().postDataJSON());
    return r.fulfill({ headers: cors, json: { ok: true, text_used: true } });
  });
  await page.route("https://api.github.com/**", (r) => r.abort());
  await page.routeWebSocket("wss://localhost/bridge", (ws) => {
    const tell = (type: string, text?: string) => ws.send(JSON.stringify({ type: `stt_${type}`, text }));
    ws.onMessage((m) => {
      if (typeof m !== "string") return;
      if (m.includes("stt_start")) {
        tell("ready");
        setTimeout(() => tell("partial", "make this"), 200);
        if (relay === "drops") setTimeout(() => ws.close(), 600);
      }
      if (m.includes("stt_stop")) {
        tell("final", "Make this shorter.");
        tell("closed");
      }
    });
  });
  await page.goto("/eulogy?annotate=1");
  await page.locator("#blog-annot-talk").click();
  return sent;
}

const text = (page: Page) => page.locator("#blog-annot-talk-text");
const said = (page: Page) => page.locator("#blog-annot-talkbox .bat-said");
const button = (page: Page, name: string) => page.locator(`#blog-annot-talkbox .bat-${name}`);

test("live words, a moving bar, an edit, then Send", async ({ page }, info) => {
  const sent = await cockpit(page, "up");
  await expect(text(page)).toHaveValue("make this");
  await expect(page.locator("#blog-annot-pill")).toBeHidden();
  const bar = page.locator("#blog-annot-talkbox .bat-level i");
  await expect.poll(() => bar.evaluate((e) => Number.parseFloat((e as HTMLElement).style.width))).toBeGreaterThan(3);
  const fits = await page.locator("#blog-annot-talkbox").boundingBox();
  expect(fits && fits.x >= 0 && fits.x + fits.width <= 390 && fits.y > 844 / 2).toBe(true);
  const para = page.locator("#content-holder p").first();
  await para.hover();
  await page.screenshot({ path: info.outputPath("talking.png") });
  await button(page, "stop").click();
  await expect(text(page)).toHaveValue("Make this shorter.");
  await expect(said(page)).toHaveText("Fix anything, then Send.");
  expect(sent).toHaveLength(0);
  await text(page).fill("Make this much shorter.");
  await page.screenshot({ path: info.outputPath("editing.png") });
  await button(page, "send").click();
  await expect(page.locator("#blog-annot-talkbox")).toBeHidden();
  expect(sent).toHaveLength(1);
  expect(sent[0].text).toBe("Make this much shorter.");
  expect(sent[0].audio.length).toBeGreaterThan(500);
  expect(sent[0].targets.length).toBeGreaterThan(0);
  expect((await para.textContent())?.replace(/\s+/g, " ").trim()).toContain(sent[0].targets[0].quote.slice(0, 30));
});

test("a relay that drops half way: it says so, and the whole recording is sent", async ({ page }, info) => {
  const sent = await cockpit(page, "drops");
  await expect(said(page)).toContainText("The live words stopped");
  await page.screenshot({ path: info.outputPath("stopped-early.png") });
  await page.waitForTimeout(500);
  await button(page, "send").click();
  await expect(page.locator("#blog-annot-talkbox")).toBeHidden();
  expect(sent[0]).toMatchObject({ text: "make this", text_whole: false });
  expect(sent[0].audio.length).toBeGreaterThan(500);
});

test("no dictation client: it records, the bar still moves, and Stop sends", async ({ page }, info) => {
  const sent = await cockpit(page, "none");
  await expect(said(page)).toContainText("can't show up live");
  await expect(text(page)).toBeHidden();
  const bar = page.locator("#blog-annot-talkbox .bat-level i");
  await expect.poll(() => bar.evaluate((e) => Number.parseFloat((e as HTMLElement).style.width))).toBeGreaterThan(3);
  await page.screenshot({ path: info.outputPath("no-live-words.png") });
  await button(page, "send").click();
  await expect(page.locator("#blog-annot-talkbox")).toBeHidden();
  expect(sent).toHaveLength(1);
  expect(sent[0].text).toBeUndefined();
  expect(sent[0].audio.length).toBeGreaterThan(500);
});

test("Send + next sends, and the next one hears words on the same microphone", async ({ page }, info) => {
  const sent = await cockpit(page, "up");
  await expect(text(page)).toHaveValue("make this");
  // Its four buttons fit a small phone, asking about Discard too.
  await page.setViewportSize({ width: 320, height: 700 });
  await button(page, "discard").click();
  await expect(button(page, "discard")).toHaveText("Really discard?");
  await page.screenshot({ path: info.outputPath("small.png") });
  const out = await page.locator("#blog-annot-talkbox .bat-row").evaluate((row) => {
    const r = row.getBoundingClientRect();
    return [...row.querySelectorAll("button")].filter((b) => {
      const q = b.getBoundingClientRect();
      return (
        q.width && (q.left < r.left - 1 || q.right > r.right + 1 || q.height < 44 || b.scrollWidth > b.clientWidth)
      );
    }).length;
  });
  expect(out).toBe(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#content-holder p").first().hover();
  await page.waitForTimeout(600); // something to hear
  await button(page, "next").click();
  await expect.poll(() => sent.length).toBe(1);
  // The box stays open, is empty, and fills with the next words.
  await expect(text(page)).toHaveValue("make this");
  await expect(page.locator("#blog-annot-talkbox .bat-bar")).toBeVisible();
  const bar = page.locator("#blog-annot-talkbox .bat-level i");
  await expect.poll(() => bar.evaluate((e) => Number.parseFloat((e as HTMLElement).style.width))).toBeGreaterThan(3);
  await page.waitForTimeout(600);
  await page.screenshot({ path: info.outputPath("next.png") });
  await button(page, "send").click();
  await expect(page.locator("#blog-annot-talkbox")).toBeHidden();
  expect(sent.map((s) => s.text)).toEqual(["Make this shorter.", "Make this shorter."]);
  for (const s of sent) expect(s.audio.length).toBeGreaterThan(500);
});
