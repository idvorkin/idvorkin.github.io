// ABOUTME: The umami_vid snippet in _includes/scripts.html: one random visitor id per browser, sent as Umami's Distinct ID.
// ABOUTME: Serves the built _site as https://idvork.in and captures the tracker's /api/send calls, so nothing reaches real Umami.
import fs from "node:fs";
import path from "node:path";
import type { BrowserContext } from "@playwright/test";
import { expect, test } from "./base-test";

const SITE = path.resolve(process.cwd(), "_site");
const UMAMI_SEND = "https://idvorkin--smilebox-umami.us-east.modal.run/api/send";

interface Send {
  type: string;
  payload: { id?: string; url?: string };
}

/** Serve _site for `origin`, capture Umami sends, and abort every other request (GA, CDNs). */
async function wire(context: BrowserContext, origin: string): Promise<Send[]> {
  const sends: Send[] = [];
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.href === UMAMI_SEND) {
      sends.push(route.request().postDataJSON() as Send);
      return route.fulfill({ json: {} });
    }
    if (url.origin !== origin) return route.abort();
    let file = path.join(SITE, decodeURIComponent(url.pathname));
    if (file.endsWith("/")) file = path.join(file, "index.html");
    if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      return route.fulfill({ status: 404, body: "" });
    }
    return route.fulfill({ path: file });
  });
  return sends;
}

async function vidCookie(context: BrowserContext) {
  return (await context.cookies()).find((c) => c.name === "umami_vid");
}

async function requireVidCookie(context: BrowserContext) {
  const cookie = await vidCookie(context);
  if (!cookie) throw new Error("no umami_vid cookie");
  return cookie;
}

test.describe("Umami visitor id", () => {
  test.skip(!fs.existsSync(path.join(SITE, "index.html")), "needs a built _site");

  test("first visit sets the cookie, a return visit sends the same id", async ({ browser }) => {
    const context = await browser.newContext();
    const sends = await wire(context, "https://idvork.in");

    const first = await context.newPage();
    await first.goto("https://idvork.in/");
    await expect.poll(() => sends.filter((s) => s.type === "event").length).toBeGreaterThan(0);

    const cookie = await requireVidCookie(context);
    const vid = cookie.value;
    expect(vid).toMatch(/^[0-9a-f-]{36}$/);
    expect(cookie.secure).toBe(true);
    expect(cookie.sameSite).toBe("Lax");
    expect(cookie.path).toBe("/");
    const daysLeft = (cookie.expires * 1000 - Date.now()) / 86_400_000;
    expect(daysLeft).toBeGreaterThan(364);
    expect(daysLeft).toBeLessThan(366);
    expect(await first.evaluate(() => localStorage.getItem("umami_vid"))).toBe(vid);
    expect(sends.every((s) => s.payload.id === vid)).toBe(true);
    expect(sends.map((s) => s.type)).toContain("identify");
    await first.close();

    sends.length = 0;
    const second = await context.newPage();
    await second.goto("https://idvork.in/td/");
    await expect.poll(() => sends.filter((s) => s.type === "event").length).toBeGreaterThan(0);
    expect(sends.every((s) => s.payload.id === vid)).toBe(true);
    expect((await requireVidCookie(context)).value).toBe(vid);
    await context.close();
  });

  test("the id survives a cleared cookie through localStorage", async ({ browser }) => {
    const context = await browser.newContext();
    const sends = await wire(context, "https://idvork.in");
    const page = await context.newPage();
    await page.goto("https://idvork.in/");
    await expect.poll(async () => (await vidCookie(context))?.value).toBeTruthy();
    const vid = (await requireVidCookie(context)).value;

    await context.clearCookies();
    sends.length = 0;
    await page.reload();
    await expect.poll(() => sends.filter((s) => s.type === "event").length).toBeGreaterThan(0);
    expect(sends.every((s) => s.payload.id === vid)).toBe(true);
    expect((await requireVidCookie(context)).value).toBe(vid);
    await context.close();
  });

  test("storage blocked: pageviews still count, but carry no id", async ({ browser }) => {
    const context = await browser.newContext();
    await context.addInitScript(() => {
      Object.defineProperty(Document.prototype, "cookie", { get: () => "", set: () => {} });
      Storage.prototype.getItem = () => null;
      Storage.prototype.setItem = () => {
        throw new Error("blocked");
      };
    });
    const sends = await wire(context, "https://idvork.in");
    const page = await context.newPage();
    await page.goto("https://idvork.in/");
    await expect.poll(() => sends.filter((s) => s.type === "event").length).toBeGreaterThan(0);
    expect(sends.every((s) => s.payload.id === undefined)).toBe(true);
    expect(sends.map((s) => s.type)).not.toContain("identify");
    await context.close();
  });

  test("Do Not Track: no cookie, no stored id, nothing sent", async ({ browser }) => {
    const context = await browser.newContext();
    await context.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "doNotTrack", { get: () => "1" });
    });
    const sends = await wire(context, "https://idvork.in");
    const page = await context.newPage();
    await page.goto("https://idvork.in/");
    await page.waitForLoadState("load");
    await page.waitForTimeout(1500); // the tracker's pageview would have fired by now
    expect(sends).toHaveLength(0);
    expect(await vidCookie(context)).toBeUndefined();
    expect(await page.evaluate(() => localStorage.getItem("umami_vid"))).toBeNull();
    expect(await page.evaluate(() => (window as { umamiConfig?: unknown }).umamiConfig)).toBeUndefined();
    await context.close();
  });

  test("off idvork.in (previews, forks): no cookie, nothing sent", async ({ browser }) => {
    const context = await browser.newContext();
    const sends = await wire(context, "https://preview.example");
    const page = await context.newPage();
    await page.goto("https://preview.example/");
    await page.waitForLoadState("load");
    await page.waitForTimeout(1500);
    expect(sends).toHaveLength(0);
    expect(await vidCookie(context)).toBeUndefined();
    await context.close();
  });
});
