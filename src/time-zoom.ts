// ABOUTME: Draws the "larger time frame" slider on /anxiety: one spike, seen through a window from an hour to 20 years.
// ABOUTME: The line is an illustration, not data. The still picture in _includes/time-zoom.html comes from the same functions.

/** The slider's whole-number stops, in hours. */
const STOPS = [1, 24, 168, 730, 8760, 175200];
const LAST_STOP = STOPS.length - 1;

export interface Drawing {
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

/** How tall the spike stands, as a share of its height in the one-hour view. */
export function spikeShare(hours: number): number {
  return hours ** -0.2;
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

// The rest of life: waves of every length from an hour up. The ones that suit the window show; the rest fade.
function everythingElse(t: number, hours: number): number {
  let sum = 0;
  for (let k = 0; k < 13; k++) {
    const period = 3 ** (k - 1);
    const fit = Math.log(period / hours) + 2.2;
    sum += Math.exp(-fit * fit * 0.5) * wave(t / period + k * 17.5);
  }
  return sum;
}

/** The line across a `width` x `height` box, with the spike at its middle. */
export function draw(hours: number, width: number, height: number, points = 120): Drawing {
  const share = spikeShare(hours);
  const zoom = Math.log(hours) / Math.log(STOPS[LAST_STOP]);
  const reach = 0.17 * hours ** -0.33; // half-width of the spike, as a share of the window
  const edge = Math.min(0.5, reach * 2.6);
  const at = (u: number, withSpike = true): string => {
    const spike = withSpike ? share * Math.exp(-((Math.abs(u) / reach) ** 1.2)) : 0;
    const rest = (0.015 + 0.075 * zoom) * everythingElse(u * hours, hours);
    return `${((u + 0.5) * width).toFixed(1)} ${(height * (0.82 - 0.76 * spike - rest)).toFixed(1)}`;
  };
  const across = (from: number, to: number, n: number, withSpike = true): string =>
    Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, withSpike)).join("L");
  const side = Math.round(points / 3);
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
      <path class="tz-ticks"/><path class="tz-line"/><path class="tz-area"/><path class="tz-spike"/>
    </svg>
    <span class="tz-window" aria-hidden="true"></span>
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
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let shown = 0;
  let frame = 0;

  const show = (position: number): void => {
    shown = position;
    const drawing = draw(windowHours(position), VIEW_WIDTH, VIEW_HEIGHT);
    for (const part of ["ticks", "line", "area", "spike"] as const) {
      live.querySelector(`.tz-${part}`)?.setAttribute("d", drawing[part]);
    }
  };

  const update = (): void => {
    const target = Number(slider.value);
    const hours = windowHours(target);
    const name = windowLabel(hours);
    label.textContent = name;
    const height = Math.round(spikeShare(hours) * 100);
    slider.setAttribute(
      "aria-valuetext",
      height === 100 ? `${name}: the spike fills the view` : `${name}: the spike is ${height}% as tall`,
    );
    cancelAnimationFrame(frame);
    if (calm.matches) {
      show(target);
      return;
    }
    const from = shown;
    let start: number | undefined;
    const step = (now: number): void => {
      start ??= now;
      const done = Math.min((now - start) / EASE_MS, 1);
      show(from + (target - from) * (1 - (1 - done) ** 2));
      if (done < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  slider.addEventListener("input", update);
  // A finger that lands on the slider and then scrolls the page moves the slider first; put it back.
  let before = slider.value;
  slider.addEventListener("pointerdown", () => {
    before = slider.value;
  });
  slider.addEventListener("pointercancel", () => {
    slider.value = before;
    update();
  });
  show(0);
  update();
  stage.append(live);
  figure.classList.add("is-live");
}
