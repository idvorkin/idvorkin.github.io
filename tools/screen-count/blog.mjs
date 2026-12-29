// ABOUTME: Draws the blog's comment bar and comment box at two commits, on made-up data, and counts both.
// ABOUTME: Writes the pictures, count.json and views.json (a change story's views, captioned with the count).

import { execFileSync } from "node:child_process";
import { mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { caption, compare, slug, storyView } from "./compare.mjs";

const COUNTER = fileURLToPath(new URL("./count_in_page.js", import.meta.url));
const SCRIPT = "assets/js/annotate.js";
const SIZES = [
  { size: "phone", width: 390, height: 844 },
  { size: "computer", width: 1440, height: 900 },
];
const SCREENS = [
  { screen: "Comment bar", root: "#blog-annot-pill" },
  { screen: "Comment box", root: "#blog-annot-card", open: commentOnTheParagraph },
];
const POST = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Made-up post</title>
<body style="font: 17px/1.5 system-ui; margin: 24px; max-width: 700px">
<span id="blog-annot-meta" data-permalink="/made-up" data-title="Made-up post" data-site-url="https://idvork.in" data-source-path="_d/made-up.md"></span>
<div id="content-holder"><h1>Made-up post</h1>
<p id="p">A cactus needs a south window and very little water in the winter months.</p></div>
<script src="/annotate.js"></script>`;
const UNSENT = [{ permalink: "/x", quote: "a cactus", comment: "shorter", ts: "2026-01-01T00:00:00.000Z" }];

async function commentOnTheParagraph(page) {
  await page.evaluate(() => {
    getSelection().selectAllChildren(document.getElementById("p"));
    document.dispatchEvent(new MouseEvent("mouseup"));
  });
  await page.locator("#blog-annot-btn").click();
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1 << 26, stdio: "pipe" });

function branchStart() {
  for (const main of ["upstream/main", "origin/main", "main"])
    try {
      return git("merge-base", main, "HEAD").trim();
    } catch {}
  throw new Error("no main branch to compare with; name the commit before the change");
}

async function serve(script) {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, "http://localhost");
    const [type, body] =
      { "/annotate.js": ["text/javascript", script], "/made-up": ["text/html", POST] }[pathname] || [];
    response.writeHead(body ? 200 : 404, { "content-type": type || "text/plain" });
    response.end(body);
  });
  await new Promise((ready) => server.listen(0, "localhost", ready));
  return server;
}

// The tool takes https://localhost for the Cockpit when the page itself is on localhost.
async function openContext(browser, origin, { size, width, height }) {
  const phone = size === "phone";
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    hasTouch: phone,
    isMobile: phone,
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  context.setDefaultTimeout(15_000);
  const headers = { "Access-Control-Allow-Origin": "*" };
  await context.route(
    (url) => url.origin !== origin,
    (route) =>
      new URL(route.request().url()).pathname === "/larry/status"
        ? route.fulfill({ headers, json: { state: "idle" } })
        : route.fulfill({ status: 503, headers, body: "" }),
  );
  await context.addInitScript((unsent) => localStorage.setItem("blogAnnotateBuffer", unsent), JSON.stringify(UNSENT));
  await context.addInitScript({ path: COUNTER });
  return context;
}

async function draw(context, origin, { root, open }) {
  const page = await context.newPage();
  // Idle, so the bar has its answer about Larry: until then it shows another state.
  await page.goto(`${origin}/made-up?annotate=1`, { waitUntil: "networkidle" });
  if (open) await open(page);
  await page.locator(root).waitFor();
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))),
  );
  const count = await page.evaluate((selector) => window.countScreen(selector), root);
  return { page, count, box: await page.locator(root).boundingBox() };
}

// One crop for both sides, so the two pictures line up.
function cropAround(boxes, { width, height }) {
  const room = 16;
  const x = Math.max(0, Math.min(...boxes.map((b) => b.x)) - room);
  const y = Math.max(0, Math.min(...boxes.map((b) => b.y)) - room);
  return {
    x,
    y,
    width: Math.min(width, Math.max(...boxes.map((b) => b.x + b.width)) + room) - x,
    height: Math.min(height, Math.max(...boxes.map((b) => b.y + b.height)) + room) - y,
  };
}

async function drawBothSides(contexts, origins, screen, size, out) {
  const [before, after] = await Promise.all(
    ["before", "after"].map((side) =>
      draw(contexts[side], origins[side], screen).catch((error) => {
        throw new Error(`${side} on a ${size.size}: ${error.message.split("\n")[0]}`);
      }),
    ),
  );
  const clip = cropAround([before.box, after.box], size);
  const shots = {};
  for (const [side, { page }] of Object.entries({ before, after })) {
    const path = join(out, `${slug(screen.screen)}-${size.size}-${side}.png`);
    shots[side] = { path, size: size.size, bytes: await page.screenshot({ path, clip, caret: "hide" }) };
    await page.close();
  }
  return {
    before: before.count,
    after: after.count,
    change: compare(before.count, after.count),
    shots,
    looksTheSame: shots.before.bytes.equals(shots.after.bytes),
  };
}

function report(line, sizes) {
  console.log(line);
  for (const [size, { before, after, change }] of Object.entries(sizes)) {
    console.log(`  ${size}: words ${before.words} → ${after.words}, buttons ${before.buttons} → ${after.buttons}`);
    for (const [label, pieces] of [
      ["words removed", change.removedTexts],
      ["words added", change.addedTexts],
      ["buttons removed", change.removedButtons],
      ["buttons added", change.addedButtons],
    ])
      if (pieces.length) console.log(`    ${label}: ${pieces.join(" | ")}`);
  }
}

export async function countBlogScreens({ before, after, out }) {
  const versions = {};
  const scripts = {};
  for (const [side, ref] of Object.entries({ before: before || branchStart(), after: after || "HEAD" })) {
    versions[side] = git("rev-parse", "--verify", `${ref}^{commit}`).trim();
    scripts[side] = git("show", `${versions[side]}:${SCRIPT}`);
  }

  const counts = {};
  const views = [];
  const servers = {};
  const browser = await chromium.launch();
  try {
    const origins = {};
    for (const side of ["before", "after"]) {
      servers[side] = await serve(scripts[side]);
      origins[side] = `http://localhost:${servers[side].address().port}`;
    }
    const drawn = Object.fromEntries(SCREENS.map(({ screen }) => [screen, {}]));
    const failures = {};
    await Promise.all(
      SIZES.map(async (size) => {
        const contexts = {
          before: await openContext(browser, origins.before, size),
          after: await openContext(browser, origins.after, size),
        };
        for (const screen of SCREENS)
          try {
            drawn[screen.screen][size.size] = await drawBothSides(contexts, origins, screen, size, out);
          } catch (error) {
            failures[screen.screen] = error.message;
          }
      }),
    );
    for (const { screen } of SCREENS) {
      if (failures[screen]) {
        console.log(`${screen}: not counted, could not draw it ${failures[screen]}`);
        continue;
      }
      const { phone, computer } = drawn[screen];
      const line = caption(screen, phone.change, computer.change);
      report(line, { phone, computer });
      const strip = ({ before, after, change }) => ({ before, after, change });
      counts[screen] = { caption: line, phone: strip(phone), computer: strip(computer) };
      if (phone.looksTheSame && computer.looksTheSame) continue;
      const pictures = (side) => [phone, computer].map(({ shots }) => shots[side]);
      views.push(storyView(screen, line, { before: pictures("before"), after: pictures("after") }, versions));
    }
  } finally {
    await browser.close();
    for (const server of Object.values(servers)) server.close();
  }
  writeFileSync(join(out, "count.json"), `${JSON.stringify({ versions, screens: counts }, null, 2)}\n`);
  writeFileSync(join(out, "views.json"), `${JSON.stringify(views, null, 2)}\n`);
  return { counts, views };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [folder, before, after] = process.argv.slice(2);
  const out = resolve(folder || "tmp/screen-count");
  mkdirSync(out, { recursive: true });
  // A failed run must not leave an earlier run's count behind to be passed on.
  for (const file of ["count.json", "views.json"]) rmSync(join(out, file), { force: true });
  try {
    const { views } = await countBlogScreens({ before, after, out });
    console.log(
      views.length ? `\nFor the story's views: ${join(out, "views.json")}` : "\nNo picture changed, so no views.",
    );
  } catch (error) {
    // A hint, never a gate: the change goes on without a count, so this exits 0.
    console.log(`Not counted: ${(error.stderr || error.message).trim()}`);
  }
}
