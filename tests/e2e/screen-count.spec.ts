// ABOUTME: Holds tools/screen-count to counts made by eye, on real versions of the comment bar and box and rule by rule.
// ABOUTME: Runs the command itself on commits in this repository's history, so it needs a full clone and no blog page.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Wall clock only: each command starts a browser of its own, which takes seconds on a loaded computer.
test.describe.configure({ timeout: 90_000 });

const run = (out: string, before: string, after: string) =>
  execFileSync("node", ["tools/screen-count/blog.mjs", out, before, after], { encoding: "utf8" });
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));

// Counted by eye in the pictures each pair of versions gives: [words, buttons].
const CHANGES = [
  {
    name: "the bar folded into one icon",
    before: "c96f46c5f",
    after: "78f8c37d0",
    screen: "Comment bar",
    seen: { phone: { before: [1, 3], after: [1, 1] }, computer: { before: [11, 5], after: [1, 1] } },
    caption: "Comment bar: −2 buttons on a phone; −10 words, −4 buttons on a computer",
  },
  {
    name: "the box cut down to quote, text and Send",
    before: "8a0bde5f7",
    after: "8a7efefb5",
    screen: "Comment box",
    seen: { phone: { before: [40, 10], after: [19, 2] }, computer: { before: [40, 10], after: [19, 1] } },
    caption: "Comment box: −21 words, −8 buttons on a phone; −21 words, −9 buttons on a computer",
  },
];

// Intent: the plan for this tool, "one command with two versions writes the pictures, the count and the views file".
for (const { name, before, after, screen, seen, caption } of CHANGES)
  test(`counts ${name} as a person does, and writes its pictures and views`, async () => {
    const out = test.info().outputPath("count");
    expect(run(out, before, after)).toContain(caption);
    const counted = read(`${out}/count.json`).screens[screen];
    for (const size of ["phone", "computer"] as const)
      for (const side of ["before", "after"] as const)
        expect([counted[size][side].words, counted[size][side].buttons], `${size} ${side}`).toEqual(seen[size][side]);

    const views = read(`${out}/views.json`);
    expect(views.map((view: any) => view.caption)).toEqual([caption]);
    const pictures = [...views[0].before, ...views[0].after];
    expect(pictures).toHaveLength(4);
    for (const { path } of pictures) expect(statSync(path).size, path).toBeGreaterThan(1000);
  });

// Intent: the plan, "the same version twice gives no change".
test("the same version twice is no change and gives no views", async () => {
  const out = test.info().outputPath("count");
  const said = run(out, "78f8c37d0", "78f8c37d0");
  expect(said).toContain("Comment bar: no change in words or buttons");
  expect(said).toContain("Comment box: no change in words or buttons");
  expect(read(`${out}/views.json`)).toEqual([]);
});

// Intent: the plan, "if a page cannot be drawn, the tool says why and the change goes on".
test("a version without the comment tool is not counted, says why, ends well and leaves no older count", async () => {
  const out = test.info().outputPath("count");
  run(out, "78f8c37d0", "78f8c37d0");
  writeFileSync(`${out}/views.json`, '[{"caption":"an older run"}]');
  const first = execFileSync("git", ["rev-list", "--max-parents=0", "HEAD"], { encoding: "utf8" }).split("\n")[0];
  expect(run(out, first, "78f8c37d0")).toMatch(/Not counted: .*annotate\.js/);
  expect(existsSync(`${out}/views.json`)).toBe(false);
});

// Intent: the plan's "what counts". Each row is one sentence of it, counted by eye: [words, buttons].
const RULES: [string, string, [number, number]][] = [
  ["a sign with no letter or digit is not a word", "<p>Esc closes · 3 left — ✕</p>", [4, 0]],
  ["the words in an empty text box count", '<textarea placeholder="What about this line?"></textarea>', [4, 0]],
  [
    "hidden and see-through text and buttons do not count",
    `<p>Send</p><p style="display:none">not here</p><p style="visibility:hidden">nor here</p>
     <div style="opacity:0"><button>Talk</button></div><p style="color:transparent">nor this</p>
     <details><summary>More</summary>folded away</details>`,
    [2, 1],
  ],
  [
    "text for screen readers only does not count",
    `<button>Send<span style="position:absolute;width:1px;height:1px;overflow:hidden">one comment</span></button>
     <a href="#p" style="position:absolute;left:-9999px">Skip to content</a>
     <span style="position:absolute;clip-path:inset(50%)">Larry is idle</span>`,
    [1, 1],
  ],
  [
    "only the words left of a cut-off line count",
    `<p style="width:9ch;overflow:hidden;white-space:nowrap;font:16px monospace">Read all comments today</p>`,
    [2, 0],
  ],
  [
    "text further down the page, or down a scrolling box inside a closed frame, counts",
    `<div style="height:200px;overflow:hidden"><div style="height:200px;overflow:auto">
     <p style="margin-bottom:900px">first</p><p>last one</p></div></div>
     <p style="margin-top:3000px">page end</p>`,
    [5, 0],
  ],
  [
    "words inside pictures do not count",
    '<svg><text y="20">Larry</text></svg><img alt="a cactus" src="data:,"><p>Chat</p>',
    [1, 0],
  ],
  [
    "a button, a link, a checkbox and a menu each count, with the words they show",
    `<button>Chat</button> <a href="#x">Read comments</a> <label><input type="checkbox"> Send straight to chat</label>
     <select><option>note</option><option>fix</option></select> <a>no link</a>`,
    [10, 4],
  ],
  ["one button inside another counts once", '<div role="button">Quote <button>Open</button></div>', [2, 1]],
];
for (const [rule, html, [words, buttons]] of RULES)
  test(`${rule}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.setContent(`<!doctype html><main>${html}</main>`);
    await page.addScriptTag({ path: "tools/screen-count/count_in_page.js" });
    const counted = await page.evaluate(() => (window as any).countScreen("main"));
    expect([counted.words, counted.buttons], JSON.stringify(counted)).toEqual([words, buttons]);
  });
