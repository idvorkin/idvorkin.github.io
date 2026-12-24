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

  it("draws the anticipated problem over the whole box, and the actual one less than half as tall", () => {
    const { feared, spike } = draw(1, 360, 120);
    const ground = 120 * 0.14;
    expect(peak(feared, 120)).toBeGreaterThan(110);
    expect((peak(spike, 120) - ground) / (peak(feared, 120) - ground)).toBeCloseTo(0.45, 1);
  });

  it("has no actual problem before it happens", () => {
    const { line, spike } = draw(1, 360, 120, 360, 0);
    expect(peak(line, 120)).toBeLessThan(25);
    expect(peak(spike, 120)).toBeLessThan(25);
  });

  it.each([2190, 8760, 4 * 8760, 175200])("makes it a small bump among taller peaks in %i hours", (hours) => {
    const { line, spike } = draw(hours, 360, 120);
    expect(peak(spike, 120)).toBeLessThan(35);
    expect(peak(line, 120)).toBeGreaterThan(peak(spike, 120) + 20);
  });

  it("keeps every other problem at its own time as the view widens", () => {
    const tallestAt = (hours: number): number => {
      const points = [...draw(hours, 1000, 120, 2000).line.matchAll(/[ML](\S+) (\S+?)(?=[LZ]|$)/g)];
      const top = points.reduce((a, b) => (Number(b[2]) < Number(a[2]) ? b : a));
      return (Number(top[1]) / 1000 - 0.5) * hours;
    };
    expect(tallestAt(2190 * 1.03) / tallestAt(2190)).toBeCloseTo(1, 1);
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

  it("has a still that matches the drawing code (rerun the drawing at 114 x 194, 120 points, if this fails)", () => {
    const panels = document.querySelectorAll<SVGGElement>(".tz-still g");
    expect([...panels].map((g) => g.dataset.hours)).toEqual(["1", "1", "2190"]);
    for (const panel of panels) {
      const drawing = draw(Number(panel.dataset.hours), 114, 194, 120, Number(panel.dataset.happened));
      for (const path of panel.querySelectorAll("path")) {
        expect(path.getAttribute("d")).toBe(drawing[path.getAttribute("class")?.slice(3) as keyof typeof drawing]);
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
    expect(slider.getAttribute("aria-valuetext")).toBe("an hour: the anticipated problem fills the view");
    slider.value = "2";
    slider.dispatchEvent(new Event("input"));
    expect(document.querySelector(".tz-window")?.textContent).toBe("a week");
    expect(slider.getAttribute("aria-valuetext")).toBe("a week: the problem is 24% as tall as it was up close");
    expect(document.querySelector(".tz-live .tz-line")?.getAttribute("d")).toBe(draw(168, 360, 120).line);
  });

  it("steps from the anticipated problem to the actual one to the actual one in context", () => {
    setupTimeZoom();
    const [anticipated, actual, context] = document.querySelectorAll("button");
    const slider = document.querySelector("input") as HTMLInputElement;
    const pressed = () => [...document.querySelectorAll("button")].map((b) => b.getAttribute("aria-pressed")).join();
    const spike = document.querySelector(".tz-live .tz-spike");
    expect(pressed()).toBe("true,false,false");
    expect(spike?.getAttribute("opacity")).toBe("0");
    actual.click();
    expect(pressed()).toBe("false,true,false");
    expect(spike?.getAttribute("opacity")).toBe("1");
    context.click();
    expect(pressed()).toBe("false,false,true");
    expect(document.querySelector(".tz-window")?.textContent).toBe("3 months");
    slider.value = "0";
    slider.dispatchEvent(new Event("input"));
    expect(pressed()).toBe("false,true,false");
    anticipated.click();
    expect(pressed()).toBe("true,false,false");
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
    expect(document.querySelector("button")?.getAttribute("aria-pressed")).toBe("true");
  });

  it("does nothing on a page without the figure", () => {
    document.body.innerHTML = "<p>no figure</p>";
    expect(() => setupTimeZoom()).not.toThrow();
  });
});
