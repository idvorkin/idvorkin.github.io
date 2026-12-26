// ABOUTME: Plays the animation on /anxiety: a problem as it feels and as it is, then the same problem as the view widens from an hour to 20 years.
// ABOUTME: Also draws the still beside it. Illustrations, not data. The includes _includes/anxiety-still.html and anxiety-view.html hold what is drawn here.

type Parts = Record<string, Record<string, string>>;

/** One frame: the sentence for this moment, and the attributes of each `data-part` in the picture ("text" is its text). */
export interface Frame {
  say: string;
  parts: Parts;
}

const clamp = (x: number): number => Math.min(1, Math.max(0, x));
/** 0 before `from`, 1 after `to`, and a gentle start and stop between. */
const ramp = (x: number, from: number, to: number): number => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const path = (points: [number, number][]): string =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
const between = (from: number, to: number, n: number): number[] =>
  Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

// ---- How much time is in view ----

const DAY = 24;
const YEAR = 8760;
const WIDEST = 20 * YEAR;

/** How wide a view of some hours is: 0 is an hour, 1 is 20 years, and each step between multiplies the time. */
const widthOf = (hours: number): number => Math.log(hours) / Math.log(WIDEST);

/** A stretch of time in plain words: "an hour", "3 days", "20 years". */
export function timeLabel(hours: number): string {
  const units: [string, number][] = [
    ["year", YEAR],
    ["month", 730],
    ["week", 168],
    ["day", DAY],
  ];
  for (const [name, size] of units) {
    const count = hours / size;
    if (Math.abs(count - 1) < 0.01) return `a ${name}`;
    if (count >= 1.5) return `${Math.round(count)} ${name}s`;
  }
  return hours < 1.5 ? "an hour" : `${Math.round(hours)} hours`;
}

// ---- The line ----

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

/** How far from its middle a peak still stands off the ground, in reaches. */
const FOOT = 2.6;

function peakShape(distance: number, reach: number): number {
  const at = (x: number): number => Math.exp(-(x ** 1.2));
  return Math.max(0, (at(Math.abs(distance) / reach) - at(FOOT)) / (1 - at(FOOT)));
}

/** Picks where the other problems fall: this one leaves room for the name over the bump, with taller peaks near it. */
const SEED = 2728;

// The other problems, each at its own fixed time and lasting from three hours to years: the tallest one at `t`, as a
// share of the picture. They come in as the view widens.
function otherPeaks(t: number, hours: number): number {
  const seen = Math.min(1, Math.log(hours) / Math.log(2190)) ** 2;
  let tallest = 0;
  for (let k = 1; k < 11; k++) {
    const lasts = 3 ** k;
    const size = lasts / hours;
    // Too thin to draw on one side, wider than the view on the other.
    const fits = clamp(size * 40 - 1) * clamp(2 - size * 4);
    if (!fits) continue;
    const every = lasts * 5;
    const cell = Math.round(t / every);
    for (let i = cell - 1; i <= cell + 1; i++) {
      const at = (i + 0.35 * lattice(i * 3 + k * 101 + SEED)) * every;
      // Some stretches have none.
      if (lattice(i * 7 + k * 53 + SEED) < -0.3) continue;
      const height = 0.85 + 0.3 * lattice(i * 5 + k * 31 + SEED);
      tallest = Math.max(tallest, fits * height * size ** 0.3 * peakShape(t - at, 0.17 * lasts));
    }
  }
  return seen * tallest;
}

/** How tall the problem is up close, as a share of how tall it feels. */
const ACTUAL = 0.4;

interface Drawing {
  /** Everything but the problem. */
  line: string;
  /** The problem as it feels, and as it is. */
  feels: string;
  is: string;
  /** The top of each, measured down the picture. */
  feelsTop: number;
  isTop: number;
}

/** The line across a `width` x `height` box, the problem at its middle. `happened` runs from 0 (not yet) to 1. */
function draw(wide: number, width: number, height: number, happened = 1): Drawing {
  const hours = WIDEST ** wide;
  // An hour in 20 years is thinner than a hair, so the problem stops shrinking while it can still be seen.
  const tall = 0.14 ** wide;
  const reach = 0.17 * 0.14 ** wide;
  const edge = reach * FOOT;
  const down = (u: number, peak: number): number => {
    // The ground stays flat and clear under the problem.
    const clear = clamp(Math.abs(u) / edge - 1);
    const others = otherPeaks(u * hours, hours);
    const rest = (0.015 + 0.03 * wide) * everythingElse(u * hours, hours);
    return height * (0.88 - 0.8 * peak - clear * (0.8 * others + rest));
  };
  const problem = (share: number, spread: number): string =>
    path(
      between(-edge * spread, edge * spread, 60).map((u) => [
        (u + 0.5) * width,
        down(u, share * peakShape(u, reach * spread)),
      ]),
    );
  const actual = ACTUAL * tall * happened;
  return {
    line: path(between(-0.5, 0.5, 300).map((u) => [(u + 0.5) * width, down(u, 0)])),
    feels: problem(tall, 1),
    is: problem(actual, 0.7),
    feelsTop: down(0, tall),
    isTop: down(0, actual),
  };
}

// ---- The still: how it feels beside how it is, zoomed out ----

/** The two halves of the still: an hour filled by the problem as it feels, and 20 years with the problem as it is. */
export function stillParts(): Parts {
  const close = draw(0, 174, 150);
  const far = draw(1, 174, 150);
  return {
    "close-line": { d: close.line },
    "close-problem": { d: close.feels },
    "far-line": { d: far.line },
    "far-problem": { d: far.is },
  };
}

// ---- The animation ----

const SECONDS = 15;
const HAPPENS = 0.12;
const HAPPENED = 0.24;
const TO_DAY = 0.4;
const TO_YEAR = 0.56;
const TO_WIDEST = 0.76;
const WIDE = 0.92;

/** How wide the view is at a moment of the story, from 0 (an hour) to 1 (20 years). It rests at a day and at a year. */
export function viewWidth(at: number): number {
  const day = widthOf(DAY);
  const year = widthOf(YEAR);
  return (
    day * ramp(at, TO_DAY, TO_DAY + 0.11) +
    (year - day) * ramp(at, TO_YEAR, TO_YEAR + 0.15) +
    (1 - year) * ramp(at, TO_WIDEST, WIDE)
  );
}

/** The picture at a moment from 0 to 1. Up close, the problem as it feels, then as it is; then only the view widens. */
export function viewFrame(at: number): Frame {
  const wide = viewWidth(at);
  const happened = ramp(at, HAPPENS, HAPPENED);
  const { line, feels, is, feelsTop, isTop } = draw(wide, 360, 200, happened);
  // The two names stand while there is room for them, then one takes over.
  const named = 1 - clamp(wide / 0.08);
  return {
    say:
      at < HAPPENS
        ? "Up close, the problem feels huge."
        : at < TO_DAY
          ? "What actually happens is smaller."
          : at < TO_YEAR
            ? "Zoom out to a day, and both shrink."
            : at < TO_WIDEST
              ? "Zoom out to a year, and other things come into view."
              : "Zoom out to 20 years, and both are one small bump.",
    parts: {
      line: { d: line },
      feels: { d: feels },
      is: { d: is, opacity: happened.toFixed(2) },
      "feels-name": {
        y: (feelsTop + 16).toFixed(1),
        opacity: named.toFixed(2),
      },
      "is-name": {
        y: (isTop - 8).toFixed(1),
        opacity: (named * happened).toFixed(2),
      },
      "both-name": {
        y: (feelsTop - 8).toFixed(1),
        opacity: clamp(wide / 0.08 - 1.5).toFixed(2),
      },
      time: { text: timeLabel(WIDEST ** wide) },
    },
  };
}

// ---- Playing it ----

function animate(figure: HTMLElement): void {
  const picture = figure.querySelector("svg");
  const words = figure.querySelector<HTMLElement>(".anx-say");
  const button = figure.querySelector("button");
  const slider = figure.querySelector("input");
  if (!picture || !words || !button || !slider || figure.classList.contains("is-live")) return;

  const named = new Map(Array.from(figure.querySelectorAll("[data-part]"), (el) => [el.getAttribute("data-part"), el]));
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let at = 0;
  let playing = false;
  let started = false;
  let onScreen = false;
  let request = 0;
  let last: number | undefined;

  const show = (moment: number): void => {
    at = clamp(moment);
    const frame = viewFrame(at);
    for (const [name, attributes] of Object.entries(frame.parts)) {
      const el = named.get(name);
      for (const [key, value] of Object.entries(attributes)) {
        if (key === "text") {
          if (el) el.textContent = value;
        } else el?.setAttribute(key, value);
      }
    }
    if (words.textContent !== frame.say) words.textContent = frame.say;
    slider.value = String(Math.round(at * 100));
    slider.setAttribute("aria-valuetext", frame.say);
  };
  const tick = (now: number): void => {
    // A slow or hidden tab picks up where it was instead of jumping ahead.
    show(at + Math.min(now - (last ?? now), 100) / 1000 / SECONDS);
    last = now;
    if (at >= 1) setPlaying(false);
    else request = requestAnimationFrame(tick);
  };
  const setPlaying = (on: boolean): void => {
    playing = on;
    cancelAnimationFrame(request);
    last = undefined;
    if (playing && onScreen) request = requestAnimationFrame(tick);
    button.textContent = playing ? "Pause" : at >= 1 ? "Play again" : "Play";
  };
  const settle = (): void => {
    button.hidden = calm.matches;
    if (calm.matches) {
      started = true;
      show(1);
      setPlaying(false);
    }
  };

  button.addEventListener("click", () => {
    started = true;
    onScreen = true;
    if (!playing && at >= 1) show(0);
    setPlaying(!playing);
  });
  slider.addEventListener("input", () => {
    started = true;
    show(Number(slider.value) / 100);
    setPlaying(false);
  });
  // A finger that lands on the slider and then scrolls the page moves the slider first; put it back.
  let before = { at, playing, started };
  slider.addEventListener("pointerdown", () => {
    before = { at, playing, started };
  });
  slider.addEventListener("pointercancel", () => {
    started = before.started;
    show(before.at);
    setPlaying(before.playing);
  });
  calm.addEventListener("change", settle);
  let beforePrint = 1;
  window.addEventListener("beforeprint", () => {
    beforePrint = at;
    show(1);
  });
  window.addEventListener("afterprint", () => show(beforePrint));

  show(0);
  setPlaying(false);
  settle();
  figure.classList.add("is-live");
  new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      // It starts by itself once; off screen it waits.
      if (onScreen && !started) {
        started = true;
        playing = true;
      }
      setPlaying(playing);
    },
    { threshold: 0.6 },
  ).observe(picture);
}

export function setupAnxietyAnimation(root: ParentNode = document): void {
  const figure = root.querySelector<HTMLElement>("[data-anxiety]");
  if (figure) animate(figure);
}
