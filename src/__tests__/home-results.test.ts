import { beforeEach, describe, expect, it } from "vitest";
import { latestOnly, rowClickUrl, shorten } from "../home-results";

describe("rowClickUrl", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div data-url="/eulogy"><a id="title" href="/eulogy">Eulogy</a> <span id="text">Wearing a silly hat</span></div>
      <div data-url="javascript:alert(1)"><span id="bad">x</span></div>
      <p id="outside">Elsewhere</p>`;
  });

  const click = (id: string, init: MouseEventInit = {}) => {
    let url: string | null = "never clicked";
    const listen = (e: Event) => {
      url = rowClickUrl(e as MouseEvent);
    };
    document.addEventListener("click", listen, { once: true });
    document.getElementById(id)?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
    return url;
  };

  it("opens the post from anywhere on its row", () => {
    expect(click("text")).toBe("/eulogy");
  });

  it("leaves the title to the browser, so Cmd-click only opens a tab", () => {
    expect(click("title")).toBeNull();
    expect(click("title", { metaKey: true })).toBeNull();
  });

  it("ignores a click with a modifier key", () => {
    for (const key of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) {
      expect(click("text", { [key]: true })).toBeNull();
    }
  });

  it("ignores clicks outside a row and addresses that are not pages", () => {
    expect(click("outside")).toBeNull();
    expect(click("bad")).toBeNull();
  });
});

describe("latestOnly", () => {
  it("is true only for the newest load", () => {
    const start = latestOnly();
    const first = start();
    expect(first()).toBe(true);
    const second = start();
    expect(first()).toBe(false);
    expect(second()).toBe(true);
  });
});

describe("shorten", () => {
  it("leaves short text alone and cuts long text to the limit", () => {
    expect(shorten("short")).toBe("short");
    expect(shorten("x".repeat(200))).toBe(`${"x".repeat(147)}...`);
  });
});
