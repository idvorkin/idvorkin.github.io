// @vitest-environment happy-dom
// ABOUTME: Unit tests for the two animations on /anxiety: the gap, and the view of a life.
// ABOUTME: Pins what each one shows when, how it plays and scrubs, and the still frames written into the includes.

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gapFrame, gapLevels, setupAnxietyAnimations, timeLabel, viewFrame, windowHours } from "../anxiety-animations";

function figure(name: string): string {
  const html = readFileSync(`_includes/anxiety-${name}.html`, "utf8");
  return html.slice(html.indexOf("<figure"), html.indexOf("</figure>") + 9);
}

/** The path's highest point, in the picture's units (smaller is higher). */
function top(path: string): number {
  return Math.min(...[...path.matchAll(/[ML]\S+ (\S+?)(?=[LZ]|$)/g)].map((m) => Number(m[1])));
}

describe("the gap", () => {
  const gap = (at: number): number => gapLevels(at).reality - gapLevels(at).expected;

  it("starts closed, opens and closes again", () => {
    expect(gap(0.1)).toBe(0);
    expect(gap(0.5)).toBeGreaterThan(80);
    expect(gap(1)).toBeCloseTo(0);
  });

  it("closes mostly from the expectation's side", () => {
    expect(gapLevels(1).expected - gapLevels(0.5).expected).toBeGreaterThan(
      gapLevels(0.5).reality - gapLevels(1).reality,
    );
  });

  it("keeps the two names a line apart, even when the lines meet", () => {
    for (let i = 0; i <= 100; i++) {
      const { parts } = gapFrame(i / 100);
      expect(Number(parts["reality-name"].y) - Number(parts["expected-name"].y)).toBeGreaterThanOrEqual(21.9);
    }
  });
});

describe("the view", () => {
  it("goes from 20 years to an hour and back", () => {
    const edges = [0, 0.5, 1].map((at) => viewFrame(at).parts.after.text);
    expect(edges).toEqual(["in 10 years", "in 30 minutes", "in 10 years"]);
    expect(windowHours(0)).toBe(1);
    expect(windowHours(1)).toBeCloseTo(175200);
  });

  it("shows every topic when wide and only home when narrow", () => {
    const shown = (at: number): number =>
      Object.entries(viewFrame(at).parts).filter(([name, a]) => name.startsWith("name-") && Number(a.opacity) === 1)
        .length;
    expect([0, 0.5, 1].map(shown)).toEqual([7, 1, 7]);
  });

  it("makes the problem fill the narrow view, and a bump lower than other peaks in the wide one", () => {
    const tall = (at: number, part = "problem", row = 252): number =>
      row - top(viewFrame(at).parts[part].d) - 0.14 * row;
    expect(tall(0.5)).toBeGreaterThan(180);
    const wide = 252 / 7;
    const bump = tall(1, "problem", 4 * wide) - 0.14 * -3 * wide;
    const others = [0, 1, 2, 4, 5, 6].map((i) => tall(1, `line-${i}`, (i + 1) * wide) + 0.14 * i * wide);
    expect(bump).toBeLessThan(12);
    expect(Math.max(...others)).toBeGreaterThan(bump);
  });

  it("draws real numbers at every step", () => {
    for (let i = 0; i <= 100; i++) expect(JSON.stringify(viewFrame(i / 100))).not.toMatch(/NaN|Infinity/);
  });

  it.each([
    [0.5, "30 minutes"],
    [1, "an hour"],
    [24, "a day"],
    [40, "2 days"],
    [87600, "10 years"],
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
    document.body.innerHTML = figure("gap");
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
    ["gap", gapFrame],
    ["view", viewFrame],
  ] as const)("has a %s still that is the last frame drawn", (name, frameAt) => {
    document.body.innerHTML = figure(name);
    const { say, parts } = frameAt(1);
    expect(document.querySelector(".anx-say")?.textContent?.trim().replace(/\s+/g, " ")).toBe(say);
    expect(document.querySelectorAll("[data-part]")).toHaveLength(Object.keys(parts).length);
    for (const [part, attributes] of Object.entries(parts)) {
      const el = document.querySelector(`[data-part="${part}"]`);
      for (const [key, value] of Object.entries(attributes)) {
        expect(key === "text" ? el?.textContent?.trim() : el?.getAttribute(key)).toBe(value);
      }
    }
  });

  it("plays once when it scrolls into view, waits while off screen, then offers to play again", () => {
    setupAnxietyAnimations();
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
    setupAnxietyAnimations();
    scroll(true);
    slider().value = "50";
    slider().dispatchEvent(new Event("input"));
    run(2);
    expect(slider().value).toBe("50");
    expect(slider().getAttribute("aria-valuetext")).toBe(gapFrame(0.5).say);
    expect(button().textContent).toBe("Play");
  });

  it("carries on when a touch on the slider turns into a page scroll", () => {
    setupAnxietyAnimations();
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
    setupAnxietyAnimations();
    scroll(true);
    run(2);
    expect(slider().value).toBe("100");
    expect(button().hidden).toBe(true);
    slider().value = "50";
    slider().dispatchEvent(new Event("input"));
    expect(document.querySelector(".anx-say")?.textContent).toBe(gapFrame(0.5).say);
  });

  it("does nothing on a page without the figures", () => {
    document.body.innerHTML = "<p>no figure</p>";
    expect(() => setupAnxietyAnimations()).not.toThrow();
  });
});
