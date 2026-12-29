// ABOUTME: The comment tool never loses what was typed: reload, close, page switch, failed or slow sends, dictation,
// ABOUTME: full storage. Phone width, a page of its own, and every request answered here: nothing reaches a Cockpit.

import { type BrowserContext, type Page, expect, test } from "./base-test";

const COCKPIT = "https://box.example-tail.ts.net";
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

type Cockpit = {
  mode: "up" | "down" | "lost" | "hang"; // lost: it lands, and the answer never comes back
  posts: { path: string; body: any }[];
  landed: Map<string, any>; // by id, as the Cockpit keeps them
  thread: { id: string; who: string; text: string }[];
};

async function serve(context: BrowserContext, baseURL: string | undefined): Promise<{ cockpit: Cockpit; url: string }> {
  const origin = (baseURL || "http://localhost:4000").replace("localhost", "127.0.0.1");
  const cockpit: Cockpit = { mode: "up", posts: [], landed: new Map(), thread: [] };
  await context.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === origin && url.pathname === "/assets/js/annotate.js") return route.continue();
    if (url.origin === origin && url.pathname.startsWith("/keep/"))
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Keep</title><main style="padding:60px 20px"><p id="a">The quick brown fox of ${url.pathname}.</p><p id="b">Another line here.</p></main><script>window.blogAnnotateSettings={repo:"o/r"}</script><script src="/assets/js/annotate.js"></script>`,
      });
    if (url.origin !== COCKPIT) return route.abort();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    if (req.method() === "POST") {
      const body = JSON.parse(req.postData() || "{}");
      cockpit.posts.push({ path: url.pathname, body });
      if (cockpit.mode === "down") return route.abort();
      if (cockpit.mode === "hang") return;
      if (!cockpit.landed.has(body.id) && url.pathname === "/page-chat")
        cockpit.thread.push({ id: body.id, who: "igor", text: body.text });
      cockpit.landed.set(body.id, body);
      if (cockpit.mode === "lost") return route.abort();
      return route.fulfill({ headers: CORS, json: { ok: true, messages: [{ id: body.id }] } });
    }
    if (cockpit.mode === "down") return route.abort();
    if (url.pathname === "/page-chat")
      return route.fulfill({ headers: CORS, json: { ok: true, messages: cockpit.thread, receipts: {} } });
    return route.fulfill({ headers: CORS, json: { ok: true, state: "idle", states: {} } });
  });
  await context.addInitScript((c) => {
    try {
      localStorage.setItem("blogAnnotate", "1");
      localStorage.setItem("blogLarryCockpit", c);
    } catch {
      /* the page's own problem */
    }
  }, COCKPIT);
  return { cockpit, url: `${origin}/keep/` };
}

async function openBox(page: Page, id = "a") {
  await page.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(document.getElementById(el) as HTMLElement);
    const sel = window.getSelection() as Selection;
    sel.removeAllRanges();
    sel.addRange(range);
    document.dispatchEvent(new MouseEvent("mouseup"));
  }, id);
  await page.locator("#blog-annot-btn").click();
  await expect(page.locator("#blog-annot-text")).toBeVisible();
}
const note = (page: Page) => page.locator("#blog-annot-text");
const chat = (page: Page) => page.locator("#blog-annot-chat-text");
const unsent = (page: Page) => page.locator('#blog-annot-chat .bac-msg[data-state="unsent"]');
const readComments = async (page: Page) => {
  await page.locator("#blog-annot-more").click();
  await page.locator("#blog-annot-open").click();
};
const openChat = async (page: Page) => {
  await page.locator("#blog-annot-more").click();
  await page.locator("#blog-annot-chat-toggle").click();
};
// what waits here, as the bar's menu puts it
const waiting = (page: Page) => page.locator("#blog-annot-more-count");
const full = (page: Page) =>
  page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });

test("a half-written note is there after a reload, at its own spot on its own page", async ({ page, baseURL }) => {
  const { url } = await serve(page.context(), baseURL);
  await page.goto(`${url}one`);
  await openBox(page);
  await note(page).pressSequentially("too stro");
  await page.reload();
  await expect(waiting(page)).toHaveText("1 unfinished");
  await openBox(page, "b");
  await expect(note(page)).toHaveValue("");
  await page.locator("#blog-annot-cancel").click();
  await openBox(page);
  await expect(note(page)).toHaveValue("too stro");
  await page.goto(`${url}two`);
  await expect(waiting(page)).toHaveText("");
});

test("a tap outside the box keeps the note; Review opens it again, and sending ends the draft", async ({
  page,
  baseURL,
}) => {
  const { url, cockpit } = await serve(page.context(), baseURL);
  await page.goto(`${url}one`);
  await openBox(page);
  await note(page).pressSequentially("half a thought");
  await page.mouse.click(5, 5);
  await expect(page.locator("#blog-annot-modal")).toBeHidden();
  await readComments(page);
  await page.locator("[data-draft]").first().click();
  await expect(note(page)).toHaveValue("half a thought");
  await page.locator("#blog-annot-send-one").click();
  await expect(waiting(page)).toHaveText("");
  expect(cockpit.posts.map((p) => p.body.annotations[0].note)).toEqual(["half a thought"]);
  await page.reload();
  await openBox(page);
  await expect(note(page)).toHaveValue("");
});

test("with storage full, Send keeps the box and the words, and closing it does too", async ({ page, baseURL }) => {
  const { url } = await serve(page.context(), baseURL);
  await page.goto(`${url}one`);
  const dialogs: string[] = [];
  page.on("dialog", (d) => {
    dialogs.push(d.type());
    return d.accept();
  });
  await full(page);
  await openBox(page);
  await note(page).pressSequentially("precious");
  await page.locator("#blog-annot-send-one").click();
  await expect(note(page)).toHaveValue("precious");
  await expect(page.locator("#blog-annot-said")).toContainText("Not sent");
  await page.locator("#blog-annot-cancel").click();
  await openBox(page);
  await expect(note(page)).toHaveValue("precious");
  await page.reload();
  expect(dialogs).toEqual(["beforeunload"]);
});

test("words that land after the box closes are kept", async ({ page, baseURL }) => {
  const { url } = await serve(page.context(), baseURL);
  await page.goto(`${url}one`);
  await openBox(page);
  await note(page).pressSequentially("the last");
  await page.evaluate(() => {
    const ta = document.getElementById("blog-annot-text") as HTMLTextAreaElement;
    document.getElementById("blog-annot-cancel")?.click();
    ta.value = "the last words"; // as the Cockpit's text box writes the recognizer's tail
    ta.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await openBox(page);
  await expect(note(page)).toHaveValue("the last words");
});

test("the chat draft survives a reload and a closed panel, on its own page only", async ({ page, baseURL }) => {
  const { url } = await serve(page.context(), baseURL);
  await page.goto(`${url}one`);
  await openChat(page);
  await chat(page).pressSequentially("not yet se");
  await page.reload();
  await expect(page.locator("#blog-annot-chat-toggle")).toHaveText("Chat · draft");
  await openChat(page);
  await expect(chat(page)).toHaveValue("not yet se");
  await page.goto(`${url}two`);
  await openChat(page);
  await expect(chat(page)).toHaveValue("");
});

test("a failed message stays, marked, while the next is typed; Retry after a reload sends it once", async ({
  page,
  baseURL,
}) => {
  const { url, cockpit } = await serve(page.context(), baseURL);
  await page.goto(`${url}one`);
  await openChat(page);
  cockpit.mode = "down";
  await chat(page).fill("first");
  await chat(page).press("Enter");
  await chat(page).pressSequentially("second, half");
  await expect(unsent(page)).toContainText("first");
  await expect(unsent(page)).toContainText("Not sent");
  await expect(chat(page)).toHaveValue("second, half");
  await page.reload();
  await expect(page.locator("#blog-annot-chat-toggle")).toHaveText("Chat · not sent");
  cockpit.mode = "up";
  await openChat(page);
  await expect(chat(page)).toHaveValue("second, half");
  await unsent(page).getByRole("button", { name: "Retry" }).click();
  await expect(unsent(page)).toHaveCount(0);
  const ids = cockpit.posts.map((p) => p.body.id);
  expect(new Set(ids).size).toBe(1);
  expect(cockpit.thread).toHaveLength(1);
});

test("a message that landed with its answer lost is not sent again", async ({ page, baseURL }) => {
  const { url, cockpit } = await serve(page.context(), baseURL);
  await page.goto(`${url}one`);
  await openChat(page);
  cockpit.mode = "lost";
  await chat(page).fill("did it land?");
  await chat(page).press("Enter");
  // the poll brings it back by its id
  await expect(page.locator("#blog-annot-chat .bac-msg:not([data-state])")).toHaveText(["did it land?"], {
    timeout: 12000,
  });
  await page.reload();
  await expect(page.locator("#blog-annot-chat-toggle")).toHaveText("Chat");
  expect(cockpit.posts).toHaveLength(1);
});

test("a message still going when the page is left is there when it comes back", async ({ page, baseURL }) => {
  const { url, cockpit } = await serve(page.context(), baseURL);
  await page.goto(`${url}one`);
  await openChat(page);
  cockpit.mode = "hang";
  await chat(page).fill("slow road");
  await chat(page).press("Enter");
  await expect.poll(() => cockpit.posts.length).toBe(1);
  cockpit.mode = "up";
  await page.goto(`${url}two`);
  await page.goto(`${url}one`);
  await openChat(page);
  await expect(unsent(page)).toContainText("slow road");
});

test("Unfinished, Not sent and their buttons fit a phone", async ({ page, baseURL }, info) => {
  const { url, cockpit } = await serve(page.context(), baseURL);
  await page.goto(`${url}one`);
  cockpit.mode = "down";
  await openBox(page);
  await note(page).fill("a note that waits");
  await page.locator("#blog-annot-send-one").click();
  await openBox(page, "b");
  await note(page).fill("half a note");
  await page.locator("#blog-annot-cancel").click();
  await readComments(page);
  await expect(page.locator("#blog-annot-card")).toContainText("Not sent");
  await page.screenshot({ path: info.outputPath("review.png") });
  await page.locator("#blog-annot-close").click();
  await openChat(page);
  await chat(page).fill("a message that waits");
  await chat(page).press("Enter");
  await expect(unsent(page)).toContainText("Not sent");
  await expect(page.locator("#blog-annot-report")).toBeVisible();
  const uncovered = await chat(page).evaluate((box) => {
    const { x, y, width, height } = box.getBoundingClientRect();
    return document.elementFromPoint(x + width / 2, y + height / 2) === box;
  });
  expect(uncovered, "the chat box, while the bar says how a send went").toBe(true);
  await page.screenshot({ path: info.outputPath("chat.png") });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  cockpit.mode = "up";
  await page.locator("#blog-annot-chat-close").click();
  await readComments(page);
  await page.locator("[data-retry]").click();
  await expect(waiting(page)).toHaveText("1 unfinished");
  expect(new Set(cockpit.posts.filter((p) => p.path === "/blog-review").map((p) => p.body.id)).size).toBe(1);
  cockpit.mode = "down";
  await openChat(page);
  for (const b of await unsent(page).getByRole("button").all())
    expect((await b.boundingBox())?.height).toBeGreaterThanOrEqual(40);
});
