// ABOUTME: Draws the picture on /anxiety: a problem as anticipated, as it was, and in a window from an hour to 20 years.
// ABOUTME: The line is an illustration, not data. The still picture in _includes/time-zoom.html comes from the same functions.

/** The slider's whole-number stops, in hours. */
const STOPS = [1, 24, 168, 730, 8760, 175200];
const LAST_STOP = STOPS.length - 1;
const THREE_MONTHS = 2190;
/** The slider position of the "in context" view: three months. */
const CONTEXT = 3.5;
/** How tall the problem turns out, as a share of the one anticipated. */
const ACTUAL = 0.45;

export interface Drawing {
  /** The problem as anticipated: a bigger peak around the same moment. */
  feared: string;
  /** The whole line. */
  line: string;
  /** The spike's own stretch of the line. */
  spike: string;
  /** The area between the spike and the line as it would run without it. */
  area: string;
  /** Hour, day, week and year marks along the bottom; the short ones drop out as they crowd together. */
  ticks: string;
}

/** Hours in view for a slider position from 0 (an hour) to 5 (20 years), evenly spaced between stops on a log scale. */
export function windowHours(position: number): number {
  const at = Math.min(Math.max(position, 0), LAST_STOP);
  const i = Math.min(Math.floor(at), LAST_STOP - 1);
  return STOPS[i] * (STOPS[i + 1] / STOPS[i]) ** (at - i);
}

/** The window in plain words: "an hour", "10 days", "20 years". */
export function windowLabel(hours: number): string {
  const units: [string, number][] = [
    ["year", 8760],
    ["month", 730],
    ["week", 168],
    ["day", 24],
    ["hour", 1],
  ];
  for (const [name, size] of units) {
    const count = hours / size;
    if (Math.abs(count - 1) < 0.01) return `${name === "hour" ? "an" : "a"} ${name}`;
    if (count > 1.9) return `${Math.round(count)} ${name}s`;
  }
  return "an hour";
}

// A window `hours` wide draws a problem that lasts `lasts` hours this tall: the longer it lasts, the bigger it is.
function shareOf(lasts: number, hours: number): number {
  return (lasts / hours) ** 0.3;
}

/** How tall a problem of an hour stands, as a share of its height in the one-hour view. It never quite disappears. */
export function spikeShare(hours: number): number {
  return 0.03 + 0.97 * shareOf(1, hours);
}

// A fixed pseudo-random value in -1..1 for each lattice point, so every visit draws the same line.
function lattice(n: number): number {
  const s = Math.sin(n * 127.1 + 3.7) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

function wave(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  return lattice(i) + (lattice(i + 1) - lattice(i)) * f * f * (3 - 2 * f);
}

// The ordinary ups and downs: waves of every length from an hour up. The ones that suit the window show; the rest fade.
function everythingElse(t: number, hours: number): number {
  let sum = 0;
  for (let k = 0; k < 13; k++) {
    const period = 3 ** (k - 1);
    const fit = Math.log(period / hours) + 2.2;
    sum += Math.exp(-fit * fit * 0.5) * wave(t / period + k * 17.5);
  }
  return sum;
}

function peakShape(distance: number, reach: number): number {
  return Math.exp(-((Math.abs(distance) / reach) ** 1.2));
}

// The other problems, each at its own fixed time and lasting from three hours to years: the tallest one at `t`, as a
// share of the box. They come in as the view widens and stand at full height from three months out.
function otherPeaks(t: number, hours: number): number {
  const seen = Math.min(1, Math.log(hours) / Math.log(THREE_MONTHS)) ** 2;
  let tallest = 0;
  for (let k = 1; k < 11; k++) {
    const lasts = 3 ** k;
    const size = lasts / hours;
    // Too thin to draw on one side, wider than the view on the other.
    const fits = Math.min(1, Math.max(0, size * 40 - 1)) * Math.min(1, Math.max(0, 2 - size * 4));
    if (!fits) continue;
    const every = lasts * 5;
    const cell = Math.round(t / every);
    for (let i = cell - 1; i <= cell + 1; i++) {
      const at = (i + 0.35 * lattice(i * 3 + k * 101)) * every;
      // Some stretches have none, and the spike keeps the ground around it.
      if (lattice(i * 7 + k * 53) < -0.3 || Math.abs(at) < lasts) continue;
      const height = 0.85 + 0.3 * lattice(i * 5 + k * 31);
      tallest = Math.max(tallest, fits * height * shareOf(lasts, hours) * peakShape(t - at, 0.17 * lasts));
    }
  }
  return seen * tallest;
}

/** The line across a `width` x `height` box, the spike at its middle. `happened` runs from 0 (not yet) to 1. */
export function draw(hours: number, width: number, height: number, points = 360, happened = 1): Drawing {
  const share = Math.max(ACTUAL * spikeShare(hours), 0.045) * happened;
  const zoom = Math.log(hours) / Math.log(STOPS[LAST_STOP]);
  const feared = 0.17 * hours ** -0.33; // half-width of the one anticipated, as a share of the window
  const reach = 0.7 * feared;
  const edge = Math.min(0.5, reach * 2.6);
  const at = (u: number, withSpike = true): string => {
    const others = otherPeaks(u * hours, hours);
    const tallest = Math.max(others, withSpike ? share * peakShape(u, reach) : 0);
    const rest = (0.015 + 0.04 * zoom) * everythingElse(u * hours, hours);
    return `${((u + 0.5) * width).toFixed(1)} ${(height * (0.86 - 0.8 * tallest - rest)).toFixed(1)}`;
  };
  const across = (from: number, to: number, n: number, withSpike = true): string =>
    Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, withSpike)).join("L");
  const side = Math.round(points / 3);
  const wide = Math.min(0.5, feared * 2.6);
  const fearedAt = (u: number): string =>
    `${((u + 0.5) * width).toFixed(1)} ${(height * (0.86 - 0.8 * spikeShare(hours) * peakShape(u, feared))).toFixed(1)}`;
  const middle = across(-edge, edge, points / 2);

  let ticks = "";
  for (const unit of [1, 24, 168, 8760]) {
    const gap = (width * unit) / hours;
    if (gap < 5 || gap >= width) continue;
    const tall = Math.min(12, 2 + gap / 8).toFixed(1);
    const first = Math.floor(-width / 2 / gap - 0.5) + 1;
    for (let i = first; (i + 0.5) * gap < width / 2; i++) {
      ticks += `M${(width / 2 + (i + 0.5) * gap).toFixed(1)} ${height}v-${tall}`;
    }
  }
  return {
    feared: `M${Array.from({ length: side * 2 + 1 }, (_, i) => fearedAt(wide * (i / side - 1))).join("L")}`,
    line: `M${edge < 0.5 ? `${across(-0.5, -edge, side)}L` : ""}${middle}${edge < 0.5 ? `L${across(edge, 0.5, side)}` : ""}`,
    spike: `M${middle}`,
    area: `M${middle}L${across(edge, -edge, side, false)}Z`,
    ticks,
  };
}

// The chart's own units. It stretches to fill its box, and the strokes don't.
const VIEW_WIDTH = 360;
const VIEW_HEIGHT = 120;
const EASE_MS = 220;

const LIVE_HTML = `
  <div class="tz-view">
    <svg viewBox="0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}" preserveAspectRatio="none" aria-hidden="true">
      <path class="tz-ticks"/><path class="tz-feared"/><path class="tz-line"/><path class="tz-area"/><path class="tz-spike"/>
    </svg>
    <span class="tz-window" aria-hidden="true"></span>
  </div>
  <div class="tz-steps" role="group" aria-label="Three ways to see one problem">
    <button type="button">Anticipated problem</button>
    <button type="button">Actual problem</button>
    <button type="button">Actual problem in context</button>
  </div>
  <div class="tz-control">
    <span aria-hidden="true">an hour</span>
    <input type="range" min="0" max="${LAST_STOP}" step="0.25" value="0" autocomplete="off" aria-labelledby="tz-question">
    <span aria-hidden="true">20 years</span>
  </div>`;

/** Lays the playable view over the still picture, which keeps its place so nothing on the page moves. */
export function setupTimeZoom(root: ParentNode = document): void {
  const figure = root.querySelector<HTMLElement>(".tz");
  const stage = figure?.querySelector<HTMLElement>(".tz-stage");
  if (!figure || !stage || figure.classList.contains("is-live")) return;

  const live = document.createElement("div");
  live.className = "tz-live";
  live.innerHTML = LIVE_HTML;
  const slider = live.querySelector("input") as HTMLInputElement;
  const label = live.querySelector(".tz-window") as HTMLElement;
  const steps = Array.from(live.querySelectorAll("button"));
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let happened = false;
  // What is on screen now: the slider's position, and how far the actual problem has grown.
  let shown = [0, 0];
  let frame = 0;

  const show = (position: number, grown: number): void => {
    shown = [position, grown];
    const drawing = draw(windowHours(position), VIEW_WIDTH, VIEW_HEIGHT, 360, grown);
    for (const part of ["ticks", "feared", "line", "area", "spike"] as const) {
      const path = live.querySelector<SVGPathElement>(`.tz-${part}`);
      path?.setAttribute("d", drawing[part]);
      // Nothing orange before it happens, and what never came fades as the view widens.
      if (part === "area" || part === "spike") path?.setAttribute("opacity", String(grown));
      if (part === "feared") path?.setAttribute("opacity", String(Math.max(0, 1 - position / 2)));
    }
  };

  const update = (): void => {
    const target = Number(slider.value);
    if (target > 0) happened = true;
    const step = target > 0 ? 2 : happened ? 1 : 0;
    steps.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === step));
    });
    const hours = windowHours(target);
    const name = windowLabel(hours);
    label.textContent = name;
    const height = Math.round(spikeShare(hours) * 100);
    slider.setAttribute(
      "aria-valuetext",
      target > 0
        ? `${name}: the problem is ${height}% as tall as it was up close`
        : `${name}: ${happened ? "the actual problem, less than half as tall as anticipated" : "the anticipated problem fills the view"}`,
    );
    const grown = happened ? 1 : 0;
    cancelAnimationFrame(frame);
    if (calm.matches) {
      show(target, grown);
      return;
    }
    const [fromPosition, fromGrown] = shown;
    // A tap on "in context" crosses the whole scale, so it takes longer than a nudge of the slider.
    const time = EASE_MS * (1 + 2 * Math.min(1, Math.abs(target - fromPosition) / CONTEXT));
    let start: number | undefined;
    const tick = (now: number): void => {
      start ??= now;
      const done = Math.min((now - start) / time, 1);
      const eased = 1 - (1 - done) ** 2;
      show(fromPosition + (target - fromPosition) * eased, fromGrown + (grown - fromGrown) * eased);
      if (done < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };

  steps.forEach((button, i) => {
    button.addEventListener("click", () => {
      happened = i > 0;
      slider.value = String(i === 2 ? CONTEXT : 0);
      update();
    });
  });
  slider.addEventListener("input", update);
  // A finger that lands on the slider and then scrolls the page moves the slider first; put it back.
  let before = { value: slider.value, happened };
  slider.addEventListener("pointerdown", () => {
    before = { value: slider.value, happened };
  });
  slider.addEventListener("pointercancel", () => {
    slider.value = before.value;
    happened = before.happened;
    update();
  });
  show(0, 0);
  update();
  stage.append(live);
  figure.classList.add("is-live");
}
