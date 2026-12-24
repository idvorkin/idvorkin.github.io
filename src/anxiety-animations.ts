// ABOUTME: Plays the two animations on /anxiety: the gap opening and closing now, and the view of a life narrowing and widening.
// ABOUTME: Illustrations, not data. The stills in _includes/anxiety-gap.html and anxiety-view.html are the last frames drawn here.

/** One frame: the sentence for this moment, and the attributes of each `data-part` in the picture ("text" is its text). */
export interface Frame {
  say: string;
  parts: Record<string, Record<string, string>>;
}

const clamp = (x: number): number => Math.min(1, Math.max(0, x));
/** 0 before `from`, 1 after `to`, and a gentle start and stop between. */
const ramp = (x: number, from: number, to: number): number => {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const path = (points: [number, number][]): string =>
  points.length ? `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}` : "";
const between = (from: number, to: number, n: number): number[] =>
  Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

// ---- The gap, now ----

const GAP_WIDTH = 278;
const DROP = 0.24;
const RELEASE = 0.6;
const CLOSED = 0.84;
const TOGETHER_AT = 22;

/** How far down the picture each line is at a moment of the story, in the picture's units. */
export function gapLevels(at: number): { expected: number; reality: number } {
  const closing = ramp(at, RELEASE, CLOSED);
  const meet = 80;
  const reality = TOGETHER_AT + 96 * ramp(at, DROP, 0.4);
  return {
    expected: TOGETHER_AT + (meet - TOGETHER_AT) * closing,
    reality: reality + (meet - reality) * closing,
  };
}

/** The gap at a moment from 0 to 1: both lines drawn up to now, and the distance between them filled in. */
export function gapFrame(at: number): Frame {
  const moments = between(0, at, Math.max(1, Math.round(at * 100)));
  const line = (which: "expected" | "reality"): [number, number][] =>
    moments.map((m) => [m * GAP_WIDTH, gapLevels(m)[which]]);
  const now = gapLevels(at);
  const x = (at * GAP_WIDTH).toFixed(1);
  // The names follow the line ends, and stand apart when the lines meet.
  const middle = (now.expected + now.reality) / 2;
  const apart = Math.max(11, (now.reality - now.expected) / 2);
  const name = (y: number): Record<string, string> => ({
    x: (at * GAP_WIDTH + 9).toFixed(1),
    y: (y + 5).toFixed(1),
  });
  return {
    say:
      at < DROP
        ? "What you expect and what happens match."
        : at < RELEASE
          ? "Reality drops, your expectation doesn’t. The gap hurts."
          : "Expect only what you can influence, and the gap closes.",
    parts: {
      gap: { d: `${path([...line("expected"), ...line("reality").reverse()])}Z` },
      expected: { d: path(line("expected")) },
      reality: { d: path(line("reality")) },
      now: { d: `M${x} ${now.expected.toFixed(1)}V${now.reality.toFixed(1)}` },
      "expected-end": { cx: x, cy: now.expected.toFixed(1) },
      "reality-end": { cx: x, cy: now.reality.toFixed(1) },
      "expected-name": name(middle - apart),
      "reality-name": name(middle + apart),
      opens: { opacity: ramp(at, DROP, DROP + 0.06).toFixed(2) },
      closes: { opacity: ramp(at, RELEASE, RELEASE + 0.06).toFixed(2) },
    },
  };
}

// ---- The view: how much time, and how many topics ----

/** Hours in view at each whole step from the narrowest view to the widest. */
const STOPS = [1, 24, 168, 730, 8760, 175200];
const TOPICS = ["Health", "Family", "Friends", "Home", "Work", "Money", "Play"];
const HOME = 3;
const VIEW_LEFT = 60;
const VIEW_WIDTH = 300;
const VIEW_HEIGHT = 252;
const NARROWS = 0.16;
const NARROW = 0.42;
const WIDENS = 0.62;
const WIDE = 0.9;

/** Hours in view, from 1 at `wide` 0 to 20 years at `wide` 1, evenly paced through hours, days, weeks, months and years. */
export function windowHours(wide: number): number {
  const at = clamp(wide) * (STOPS.length - 1);
  const i = Math.min(Math.floor(at), STOPS.length - 2);
  return STOPS[i] * (STOPS[i + 1] / STOPS[i]) ** (at - i);
}

/** A stretch of time in plain words: "30 minutes", "a day", "10 years". */
export function timeLabel(hours: number): string {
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
    if (count >= 1.5) return `${Math.round(count)} ${name}s`;
  }
  return `${Math.round(hours * 6) * 10} minutes`;
}

// A fixed pseudo-random value in -1..1 for each lattice point, so every visit draws the same lines.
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
function everythingElse(t: number, hours: number, topic: number): number {
  let sum = 0;
  for (let k = 0; k < 13; k++) {
    const period = 3 ** (k - 1);
    const fit = Math.log(period / hours) + 2.2;
    sum += Math.exp(-fit * fit * 0.5) * wave(t / period + k * 17.5 + topic * 391);
  }
  return sum;
}

function peakShape(distance: number, reach: number): number {
  return Math.exp(-((Math.abs(distance) / reach) ** 1.2));
}

// A topic's other problems, each at its own fixed time and lasting from three hours to years: the tallest one at `t`, as
// a share of the row. They come in as the view widens.
function otherPeaks(t: number, hours: number, topic: number): number {
  const seen = Math.min(1, Math.log(hours) / Math.log(2190)) ** 2;
  let tallest = 0;
  for (let k = 1; k < 11; k++) {
    const lasts = 3 ** k;
    const size = lasts / hours;
    // Too thin to draw on one side, wider than the view on the other.
    const fits = clamp(size * 20 - 1) * clamp(2 - size * 4);
    if (!fits) continue;
    const every = lasts * 5;
    const cell = Math.round(t / every);
    for (let i = cell - 1; i <= cell + 1; i++) {
      const seed = topic * 977;
      const at = (i + 0.35 * lattice(i * 3 + k * 101 + seed)) * every;
      // Some stretches have none.
      if (lattice(i * 7 + k * 53 + seed) < -0.3) continue;
      const height = 0.85 + 0.3 * lattice(i * 5 + k * 31 + seed);
      tallest = Math.max(tallest, fits * height * size ** 0.3 * peakShape(t - at, 0.17 * lasts));
    }
  }
  return seen * tallest;
}

/** How wide the view is at a moment of the story: 1 is 20 years and every topic, 0 is an hour of one. */
export function viewWidth(at: number): number {
  return 1 - ramp(at, NARROWS, NARROW) + ramp(at, WIDENS, WIDE);
}

/** The view at a moment from 0 to 1. The problem never changes; how much else is in view does. */
export function viewFrame(at: number): Frame {
  const wide = viewWidth(at);
  const hours = windowHours(wide);
  const row = VIEW_HEIGHT / TOPICS.length ** wide;
  const top = (topic: number): number => VIEW_HEIGHT / 2 + (topic - HOME - 0.5) * row;
  // An hour in 20 years is thinner than a hair, so the bump stops shrinking while it can still be seen.
  const reach = 0.119 * 0.14 ** wide;
  const tall = 0.3 ** wide;
  const edge = Math.min(0.5, reach * 2.6);
  const point = (u: number, topic: number, problem: boolean): [number, number] => {
    const t = u * hours;
    // The problem's own row stays clear around it.
    const clear = topic === HOME ? clamp(Math.abs(u) / edge - 1) : 1;
    const peak = Math.max(clear * otherPeaks(t, hours, topic), problem ? tall * peakShape(u, reach) : 0);
    const rest = (0.015 + 0.04 * wide) * everythingElse(t, hours, topic);
    return [(u + 0.5) * VIEW_WIDTH, top(topic) + row * (0.86 - 0.8 * peak - rest)];
  };

  const parts: Frame["parts"] = {};
  TOPICS.forEach((_, topic) => {
    const center = top(topic) + row / 2;
    const inView = top(topic) < VIEW_HEIGHT && top(topic) + row > 0;
    const us =
      topic === HOME
        ? [...between(-0.5, -edge, 80), ...between(-edge, edge, 60), ...between(edge, 0.5, 80)]
        : between(-0.5, 0.5, 180);
    parts[`line-${topic}`] = { d: inView ? path(us.map((u) => point(u, topic, topic === HOME))) : "" };
    parts[`name-${topic}`] = {
      y: (center + 5).toFixed(1),
      opacity: clamp(Math.min(center, VIEW_HEIGHT - center) / 10 - 0.2).toFixed(2),
    };
  });
  const problem = between(-edge, edge, 60).map((u) => point(u, HOME, true));
  const ground = between(edge, -edge, 30).map((u) => point(u, HOME, false));
  // At its narrowest the box is the frame, just inside its edge.
  const widest = VIEW_WIDTH / 2 - 1.5;
  const half = widest * (15 / widest) ** wide;
  const boxTop = Math.max(1.5, top(HOME));
  const each = timeLabel(hours / 2);
  return {
    say:
      at < NARROWS
        ? "Most days you see years, and your whole life."
        : at < NARROW
          ? "Anxiety hits. The years drop out of view, and so do the other topics."
          : at < WIDENS
            ? "Now one bad hour at home is all you can see."
            : "Zoom out. The same hour is one small bump.",
    parts: {
      ...parts,
      area: { d: `${path([...problem, ...ground])}Z` },
      problem: { d: path(problem) },
      box: {
        x: (VIEW_WIDTH / 2 - half).toFixed(1),
        y: boxTop.toFixed(1),
        width: (2 * half).toFixed(1),
        height: (VIEW_HEIGHT - 2 * boxTop).toFixed(1),
      },
      before: { text: `${each} ago` },
      after: { text: `in ${each}` },
    },
  };
}

// ---- Playing them ----

function animate(figure: HTMLElement, seconds: number, frameAt: (at: number) => Frame): void {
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
    const frame = frameAt(at);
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
    show(at + Math.min(now - (last ?? now), 100) / 1000 / seconds);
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

export function setupAnxietyAnimations(root: ParentNode = document): void {
  for (const figure of Array.from(root.querySelectorAll<HTMLElement>("[data-anxiety]"))) {
    if (figure.dataset.anxiety === "gap") animate(figure, 13, gapFrame);
    else animate(figure, 17, viewFrame);
  }
}
