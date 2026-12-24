// @vitest-environment happy-dom
// ABOUTME: Unit tests for the "larger time frame" slider on /anxiety.
// ABOUTME: Pins the time scale, the shrinking spike, the live view's wiring, and the still picture baked into the include.

import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { draw, setupTimeZoom, spikeShare, windowHours, windowLabel } from "../time-zoom";

const include = readFileSync("_includes/time-zoom.html", "utf8");
const figure = include.slice(include.indexOf("<figure"), include.indexOf("</figure>") + 9);

/** The path's highest point above the bottom of its box, in the box's units. */
function peak(path: string, height: number): number {
  return height - Math.min(...[...path.matchAll(/[ML]\S+ (\S+?)(?=[LZ]|$)/g)].map((m) => Number(m[1])));
}

describe("the time scale", () => {
  it.each([
    [0, "an hour"],
    [1, "a day"],
    [2, "a week"],
    [3, "a month"],
    [4, "a year"],
    [5, "20 years"],
  ])("stop %i shows %s", (position, label) => {
    expect(windowLabel(windowHours(position))).toBe(label);
  });

  it("names every quarter step, always further out than the one before", () => {
    const labels = Array.from({ length: 21 }, (_, i) => windowLabel(windowHours(i / 4)));
    expect(new Set(labels).size).toBe(21);
    expect(labels.slice(0, 5)).toEqual(["an hour", "2 hours", "5 hours", "11 hours", "a day"]);
  });

  it("stays inside its ends", () => {
    expect(windowHours(-1)).toBe(1);
    expect(windowHours(9)).toBeCloseTo(175200);
  });
});

describe("the drawing", () => {
  it("shrinks the spike at every step out", () => {
    const shares = Array.from({ length: 21 }, (_, i) => spikeShare(windowHours(i / 4)));
    expect(shares[0]).toBe(1);
    for (let i = 1; i < shares.length; i++) expect(shares[i]).toBeLessThan(shares[i - 1]);
  });

  it("fills most of the box in the one-hour view and little of it in 20 years", () => {
    expect(peak(draw(1, 360, 120).spike, 120)).toBeGreaterThan(100);
    expect(peak(draw(175200, 360, 120).spike, 120)).toBeLessThan(45);
  });

  it("keeps the line inside the box at every step", () => {
    for (let i = 0; i <= 100; i++) {
      const { line } = draw(windowHours(i / 20), 360, 120);
      expect(line).not.toContain("NaN");
      expect(peak(line, 120)).toBeLessThan(120);
      expect(Math.max(...[...line.matchAll(/ (\d+\.\d)/g)].map((m) => Number(m[1])))).toBeLessThan(120);
    }
  });
});

describe("the page", () => {
  beforeEach(() => {
    document.body.innerHTML = figure;
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("has a still that matches the drawing code (rerun the drawing at 114 x 150, 60 points, if this fails)", () => {
    const panels = document.querySelectorAll<SVGGElement>(".tz-still g");
    expect([...panels].map((g) => g.dataset.hours)).toEqual(["1", "168", "175200"]);
    for (const panel of panels) {
      const drawing = draw(Number(panel.dataset.hours), 114, 150, 60);
      for (const part of ["line", "area", "spike", "ticks"] as const) {
        expect(panel.querySelector(`.tz-${part}`)?.getAttribute("d") ?? "").toBe(drawing[part]);
      }
    }
  });

  it("adds one slider with a name and keeps the still in place", () => {
    setupTimeZoom();
    setupTimeZoom();
    const sliders = document.querySelectorAll("input");
    expect(sliders).toHaveLength(1);
    expect(document.getElementById(sliders[0].getAttribute("aria-labelledby") ?? "")?.textContent).toContain(
      "larger time frame",
    );
    expect(document.querySelector(".tz-still")).not.toBeNull();
  });

  it("redraws, renames the window and says it aloud when the slider moves", () => {
    setupTimeZoom();
    const slider = document.querySelector("input") as HTMLInputElement;
    expect(slider.getAttribute("aria-valuetext")).toBe("an hour: the spike fills the view");
    slider.value = "2";
    slider.dispatchEvent(new Event("input"));
    expect(document.querySelector(".tz-window")?.textContent).toBe("a week");
    expect(slider.getAttribute("aria-valuetext")).toBe("a week: the spike is 36% as tall");
    expect(document.querySelector(".tz-live .tz-line")?.getAttribute("d")).toBe(draw(168, 360, 120).line);
  });

  it("puts the slider back when a touch on it turns into a page scroll", () => {
    setupTimeZoom();
    const slider = document.querySelector("input") as HTMLInputElement;
    slider.dispatchEvent(new Event("pointerdown"));
    slider.value = "2.5";
    slider.dispatchEvent(new Event("input"));
    slider.dispatchEvent(new Event("pointercancel"));
    expect(slider.value).toBe("0");
    expect(document.querySelector(".tz-window")?.textContent).toBe("an hour");
  });

  it("does nothing on a page without the figure", () => {
    document.body.innerHTML = "<p>no figure</p>";
    expect(() => setupTimeZoom()).not.toThrow();
  });
});
