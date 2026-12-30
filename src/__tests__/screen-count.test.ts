// ABOUTME: Checks how two counts of one screen become a pull request's caption and views.
// ABOUTME: The counts are real readings of the comment bar and comment box; the browser half is tests/e2e/screen-count.spec.ts.

import { describe, expect, it } from "vitest";
import { caption, compare, storyView } from "../../tools/screen-count/compare.mjs";

const count = (texts: string[], names: string[], words: number) => ({ texts, names, words, buttons: names.length });

const wideBar = count(
  ["Review (1)", "Send 1 comment", "Read comments", "Check connection", "Chat", "Talk"],
  ["Send 1 comment", "Read comments", "Check connection", "Chat", "Talk"],
  11,
);
const phoneBar = count(["1"], ["More, 1 comment not sent", "Chat", "Talk"], 1);
const icon = count(["1"], ["Chat and Talk, 1 comment not sent, Larry: idle, ready"], 1);

// Intent for all: the plan for this tool, "one line per changed screen, both sizes only when they differ".
describe("the caption", () => {
  it("names both sizes when they differ, and leaves out what did not change", () => {
    expect(caption("Comment bar", compare(phoneBar, icon), compare(wideBar, icon))).toBe(
      "Comment bar: −2 buttons on a phone; −10 words, −4 buttons on a computer",
    );
  });

  it("says it once when both sizes changed alike, with a plus for what was added and one word in the singular", () => {
    const withCheck = count([...wideBar.texts, "Check"], [...wideBar.names, "Check"], 12);
    const change = compare(wideBar, withCheck);
    expect(caption("Comment bar", change, change)).toBe("Comment bar: +1 word, +1 button");
  });

  it("says so when words were swapped and the total is the same", () => {
    const save = count(["Save"], ["Save"], 1);
    const send = count(["Send"], ["Send"], 1);
    expect(caption("Comment box", compare(save, send), compare(save, send))).toBe(
      "Comment box: words swapped, same total",
    );
  });

  it("says so when one icon button took another's place", () => {
    const change = compare(count([], ["Chat"], 0), count([], ["Talk"], 0));
    expect(caption("Comment bar", change, change)).toBe("Comment bar: buttons swapped, same total");
  });

  it("takes a number that ticked, or the same words in other tags, for no change", () => {
    const ticked = count(["Review", "(2)", ...wideBar.texts.slice(1)], wideBar.names, 11);
    const change = compare(wideBar, ticked);
    expect(caption("Comment bar", change, change)).toBe("Comment bar: no change in words or buttons");
  });
});

// Intent: the plan, "the added and removed pieces go in the tool's own output".
it("lists each added and removed piece, counting repeats", () => {
  const change = compare(count(["Chat", "Chat", "Talk"], ["Chat", "Chat"], 3), count(["Chat", "Send"], ["Chat"], 2));
  expect(change).toMatchObject({
    removedTexts: ["Chat", "Talk"],
    addedTexts: ["Send"],
    removedButtons: ["Chat"],
    addedButtons: [],
  });
});

// Intent: the plan, "the crewmate passes that file on and adds only inspected and faults".
it("shapes a story's view: the caption, and each picture with the commit it shows", () => {
  const pictures = {
    before: [{ path: "/out/comment-bar-phone-before.png", size: "phone" }],
    after: [{ path: "/out/comment-bar-phone-after.png", size: "phone" }],
  };
  const versions = { before: "c96f46c5f", after: "78f8c37d0" };
  expect(storyView("Comment bar", "Comment bar: −2 buttons", pictures, versions)).toEqual({
    id: "comment-bar",
    caption: "Comment bar: −2 buttons",
    kind: "changed",
    before: [
      {
        path: "/out/comment-bar-phone-before.png",
        alt: "Comment bar on a phone, before, made-up data",
        captureHead: "c96f46c5f",
      },
    ],
    after: [
      {
        path: "/out/comment-bar-phone-after.png",
        alt: "Comment bar on a phone, after, made-up data",
        captureHead: "78f8c37d0",
      },
    ],
  });
});
