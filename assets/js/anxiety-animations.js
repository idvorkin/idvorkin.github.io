const y = (t) => Math.min(1, Math.max(0, t)), A = (t, e, n) => {
  const s = y((t - e) / (n - e));
  return s * s * (3 - 2 * s);
}, k = (t) => `M${t.map(([e, n]) => `${e.toFixed(1)} ${n.toFixed(1)}`).join("L")}`, q = (t, e, n) => Array.from({ length: n + 1 }, (s, o) => t + (e - t) * o / n);
const Y = (t) => Math.log(t) / Math.log(175200);
function N(t) {
  const e = [
    ["year", 8760],
    ["month", 730],
    ["week", 168],
    ["day", 24]
  ];
  for (const [n, s] of e) {
    const o = t / s;
    if (Math.abs(o - 1) < 0.01) return `a ${n}`;
    if (o >= 1.5) return `${Math.round(o)} ${n}s`;
  }
  return t < 1.5 ? "an hour" : `${Math.round(t)} hours`;
}
function b(t) {
  const e = Math.sin(t * 127.1 + 3.7) * 43758.5453;
  return (e - Math.floor(e)) * 2 - 1;
}
function _(t) {
  const e = Math.floor(t), n = t - e;
  return b(e) + (b(e + 1) - b(e)) * n * n * (3 - 2 * n);
}
function j(t, e) {
  let n = 0;
  for (let s = 0; s < 13; s++) {
    const o = 3 ** (s - 1), i = Math.log(o / e) + 2.2;
    n += Math.exp(-i * i * 0.5) * _(t / o + s * 17.5);
  }
  return n;
}
const g = 2.6;
function W(t, e) {
  const n = (s) => Math.exp(-(s ** 1.2));
  return Math.max(0, (n(Math.abs(t) / e) - n(g)) / (1 - n(g)));
}
const S = 2728;
function Z(t, e) {
  const n = Math.min(1, Math.log(e) / Math.log(2190)) ** 2;
  let s = 0;
  for (let o = 1; o < 11; o++) {
    const i = 3 ** o, f = i / e, r = y(f * 40 - 1) * y(2 - f * 4);
    if (!r) continue;
    const a = i * 5, c = Math.round(t / a);
    for (let l = c - 1; l <= c + 1; l++) {
      const u = (l + 0.35 * b(l * 3 + o * 101 + S)) * a;
      if (b(l * 7 + o * 53 + S) < -0.3) continue;
      const m = 0.85 + 0.3 * b(l * 5 + o * 31 + S);
      s = Math.max(s, r * m * f ** 0.3 * W(t - u, 0.17 * i));
    }
  }
  return n * s;
}
const z = 0.4;
function w(t, e, n, s = 1) {
  const o = 175200 ** t, i = 0.14 ** t, f = 0.17 * 0.14 ** t, r = f * g, a = (u, m) => {
    const d = y(Math.abs(u) / r - 1), M = Z(u * o, o), p = (0.015 + 0.03 * t) * j(u * o, o);
    return n * (0.88 - 0.8 * m - d * (0.8 * M + p));
  }, c = (u, m) => k(
    q(-r * m, r * m, 60).map((d) => [
      (d + 0.5) * e,
      a(d, u * W(d, f * m))
    ])
  ), l = z * i * s;
  return {
    line: k(q(-0.5, 0.5, 300).map((u) => [(u + 0.5) * e, a(u, 0)])),
    feels: c(i, 1),
    is: c(l, 0.7),
    feelsTop: a(0, i),
    isTop: a(0, l)
  };
}
function Q() {
  const t = w(0, 174, 150), e = w(1, 174, 150);
  return {
    "close-line": { d: t.line },
    "close-problem": { d: t.feels },
    "far-line": { d: e.line },
    "far-problem": { d: e.is }
  };
}
const H = 15, I = 0.12, U = 0.24, F = 0.4, T = 0.56, $ = 0.76, B = 0.92;
function G(t) {
  const e = Y(24), n = Y(8760);
  return e * A(t, F, F + 0.11) + (n - e) * A(t, T, T + 0.15) + (1 - n) * A(t, $, B);
}
function J(t) {
  const e = G(t), n = A(t, I, U), { line: s, feels: o, is: i, feelsTop: f, isTop: r } = w(e, 360, 200, n), a = 1 - y(e / 0.08);
  return {
    say: t < I ? "Up close, the problem feels huge." : t < F ? "What actually happens is smaller." : t < T ? "Zoom out to a day, and both shrink." : t < $ ? "Zoom out to a year, and other things come into view." : "Zoom out to 20 years, and both are one small bump.",
    parts: {
      line: { d: s },
      feels: { d: o },
      is: { d: i, opacity: n.toFixed(2) },
      "feels-name": {
        y: (f + 16).toFixed(1),
        opacity: a.toFixed(2)
      },
      "is-name": {
        y: (r - 8).toFixed(1),
        opacity: (a * n).toFixed(2)
      },
      "both-name": {
        y: (f - 8).toFixed(1),
        opacity: y(e / 0.08 - 1.5).toFixed(2)
      },
      time: { text: N(175200 ** e) }
    }
  };
}
function K(t) {
  const e = t.querySelector("svg"), n = t.querySelector(".anx-say"), s = t.querySelector("button"), o = t.querySelector("input");
  if (!e || !n || !s || !o || t.classList.contains("is-live")) return;
  const i = new Map(Array.from(t.querySelectorAll("[data-part]"), (h) => [h.getAttribute("data-part"), h])), f = window.matchMedia("(prefers-reduced-motion: reduce)");
  let r = 0, a = !1, c = !1, l = !1, u = 0, m;
  const d = (h) => {
    r = y(h);
    const x = J(r);
    for (const [C, R] of Object.entries(x.parts)) {
      const v = i.get(C);
      for (const [P, O] of Object.entries(R))
        P === "text" ? v && (v.textContent = O) : v?.setAttribute(P, O);
    }
    n.textContent !== x.say && (n.textContent = x.say), o.value = String(Math.round(r * 100)), o.setAttribute("aria-valuetext", x.say);
  }, M = (h) => {
    d(r + Math.min(h - (m ?? h), 100) / 1e3 / H), m = h, r >= 1 ? p(!1) : u = requestAnimationFrame(M);
  }, p = (h) => {
    a = h, cancelAnimationFrame(u), m = void 0, a && l && (u = requestAnimationFrame(M)), s.textContent = a ? "Pause" : r >= 1 ? "Play again" : "Play";
  }, D = () => {
    s.hidden = f.matches, f.matches && (c = !0, d(1), p(!1));
  };
  s.addEventListener("click", () => {
    c = !0, l = !0, !a && r >= 1 && d(0), p(!a);
  }), o.addEventListener("input", () => {
    c = !0, d(Number(o.value) / 100), p(!1);
  });
  let E = { at: r, playing: a, started: c };
  o.addEventListener("pointerdown", () => {
    E = { at: r, playing: a, started: c };
  }), o.addEventListener("pointercancel", () => {
    c = E.started, d(E.at), p(E.playing);
  }), f.addEventListener("change", D);
  let L = 1;
  window.addEventListener("beforeprint", () => {
    L = r, d(1);
  }), window.addEventListener("afterprint", () => d(L)), d(0), p(!1), D(), t.classList.add("is-live"), new IntersectionObserver(
    ([h]) => {
      l = h.isIntersecting, l && !c && (c = !0, a = !0), p(a);
    },
    { threshold: 0.6 }
  ).observe(e);
}
function V(t = document) {
  const e = t.querySelector("[data-anxiety]");
  e && K(e);
}
export {
  V as setupAnxietyAnimation,
  Q as stillParts,
  N as timeLabel,
  J as viewFrame,
  G as viewWidth
};
//# sourceMappingURL=anxiety-animations.js.map
