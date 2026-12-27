// @vitest-environment happy-dom
// ABOUTME: Unit tests for the animation on /anxiety: a problem as it feels and as it is, then zoomed out in time.
// ABOUTME: Pins what it shows when, how it plays and scrubs, and the drawings written into the includes.

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setupAnxietyAnimation, stillParts, timeLabel, viewFrame, viewWidth } from "../anxiety-animations";

function figure(name: string): string {
  const html = readFileSync(`_includes/anxiety-${name}.html`, "utf8");
  return html.slice(html.indexOf("<figure"), html.indexOf("</figure>") + 9);
}

/** How far the path's highest point stands above its lowest, in the picture's units. */
function rise(path: string): number {
  const ys = [...path.matchAll(/[ML]\S+ ([\d.]+)/g)].map((m) => Number(m[1]));
  return Math.max(...ys) - Math.min(...ys);
}

describe("the animation", () => {
  const shown = (at: number, part: string): number => Number(viewFrame(at).parts[part].opacity);
  const tall = (at: number, part: string): number => rise(viewFrame(at).parts[part].d);

  it("first shows, up close, the problem as it feels and as it is, both named", () => {
    for (const at of [0.25, 0.4]) {
      expect(viewFrame(at).parts.time.text).toBe("an hour");
      expect([shown(at, "feels-name"), shown(at, "is-name"), shown(at, "both-name")]).toEqual([1, 1, 0]);
      expect(tall(at, "feels")).toBeGreaterThan(150);
      expect(tall(at, "is")).toBeLessThan(tall(at, "feels") / 2);
      expect(tall(at, "is")).toBeGreaterThan(50);
    }
  });

  it("then zooms out through a day and a year to 20 years, and never back in", () => {
    expect([0.4, 0.53, 0.74, 1].map((at) => viewFrame(at).parts.time.text)).toEqual([
      "an hour",
      "a day",
      "a year",
      "20 years",
    ]);
    for (let i = 1; i <= 100; i++) expect(viewWidth(i / 100)).toBeGreaterThanOrEqual(viewWidth((i - 1) / 100));
  });

  it("ends with both as a small bump under taller peaks", () => {
    expect(tall(1, "feels")).toBeLessThan(25);
    expect(tall(1, "is")).toBeGreaterThan(5);
    expect(tall(1, "line")).toBeGreaterThan(3 * tall(1, "feels"));
    expect([shown(1, "feels-name"), shown(1, "is-name"), shown(1, "both-name")]).toEqual([0, 0, 1]);
  });

  it("draws real numbers at every step", () => {
    for (let i = 0; i <= 100; i++) expect(JSON.stringify(viewFrame(i / 100))).not.toMatch(/NaN|Infinity/);
  });

  it.each([
    [1, "an hour"],
    [5, "5 hours"],
    [24, "a day"],
    [40, "2 days"],
    [175200, "20 years"],
  ])("calls %d hours %s", (hours, label) => {
    expect(timeLabel(hours)).toBe(label);
  });
});

describe("the page", () => {
  let calm = false;
  let scroll: (onScreen: boolean) => void;
  let frames: FrameRequestCallback[];
  let clock: number;
  /** Runs the animation for some seconds, 50 ms a frame. */
  const run = (seconds: number): void => {
    for (let t = 0; t < seconds * 20; t++) {
      clock += 50;
      for (const frame of frames.splice(0)) frame(clock);
    }
  };
  const button = () => document.querySelector("button") as HTMLButtonElement;
  const slider = () => document.querySelector("input") as HTMLInputElement;

  beforeEach(() => {
    calm = false;
    frames = [];
    clock = 0;
    document.body.innerHTML = figure("view");
    vi.stubGlobal("matchMedia", () => ({ matches: calm, addEventListener: () => {} }));
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
    vi.stubGlobal("cancelAnimationFrame", () => frames.splice(0));
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          scroll = (isIntersecting) => callback([{ isIntersecting }]);
        }
        observe(): void {}
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["still", stillParts()],
    ["view", viewFrame(1).parts],
  ])("has in anxiety-%s.html what the code draws", (name, parts) => {
    document.body.innerHTML = figure(name);
    expect(document.querySelectorAll("[data-part]")).toHaveLength(Object.keys(parts).length);
    for (const [part, attributes] of Object.entries(parts)) {
      const el = document.querySelector(`[data-part="${part}"]`);
      for (const [key, value] of Object.entries(attributes)) {
        expect(key === "text" ? el?.textContent?.trim() : el?.getAttribute(key)).toBe(value);
      }
    }
  });

  it("says in the include what the last frame says", () => {
    expect(document.querySelector(".anx-say")?.textContent?.trim().replace(/\s+/g, " ")).toBe(viewFrame(1).say);
  });

  it("plays once when it scrolls into view, waits while off screen, then offers to play again", () => {
    setupAnxietyAnimation();
    run(2);
    expect(slider().value).toBe("0");
    scroll(true);
    run(5);
    expect(button().textContent).toBe("Pause");
    const reached = Number(slider().value);
    expect(reached).toBeGreaterThan(20);
    scroll(false);
    run(5);
    expect(Number(slider().value)).toBe(reached);
    scroll(true);
    run(20);
    expect(slider().value).toBe("100");
    expect(button().textContent).toBe("Play again");
    scroll(false);
    scroll(true);
    run(2);
    expect(slider().value).toBe("100");
    button().click();
    run(2);
    expect(Number(slider().value)).toBeLessThan(50);
  });

  it("stops where the slider is put, and says what is there", () => {
    setupAnxietyAnimation();
    scroll(true);
    slider().value = "50";
    slider().dispatchEvent(new Event("input"));
    run(2);
    expect(slider().value).toBe("50");
    expect(slider().getAttribute("aria-valuetext")).toBe(viewFrame(0.5).say);
    expect(button().textContent).toBe("Play");
  });

  it("carries on when a touch on the slider turns into a page scroll", () => {
    setupAnxietyAnimation();
    scroll(true);
    run(1);
    const reached = Number(slider().value);
    slider().dispatchEvent(new Event("pointerdown"));
    slider().value = "90";
    slider().dispatchEvent(new Event("input"));
    slider().dispatchEvent(new Event("pointercancel"));
    expect(Number(slider().value)).toBe(reached);
    expect(button().textContent).toBe("Pause");
  });

  it("stands on the last frame under reduced motion, and still scrubs", () => {
    calm = true;
    setupAnxietyAnimation();
    scroll(true);
    run(2);
    expect(slider().value).toBe("100");
    expect(button().hidden).toBe(true);
    slider().value = "50";
    slider().dispatchEvent(new Event("input"));
    expect(document.querySelector(".anx-say")?.textContent).toBe(viewFrame(0.5).say);
  });

  it("does nothing on a page without the figure", () => {
    document.body.innerHTML = "<p>no figure</p>";
    expect(() => setupAnxietyAnimation()).not.toThrow();
  });
});
