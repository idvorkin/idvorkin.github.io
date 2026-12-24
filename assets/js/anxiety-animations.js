const g = (t) => Math.min(1, Math.max(0, t)), L = (t, e, n) => {
  const o = g((t - e) / (n - e));
  return o * o * (3 - 2 * o);
}, T = (t) => t.length ? `M${t.map(([e, n]) => `${e.toFixed(1)} ${n.toFixed(1)}`).join("L")}` : "", b = (t, e, n) => Array.from({ length: n + 1 }, (o, s) => t + (e - t) * s / n);
function W(t) {
  const e = L(t, 0.6, 0.84), n = 80, o = 22 + 96 * L(t, 0.24, 0.4);
  return {
    expected: 22 + (n - 22) * e,
    reality: o + (n - o) * e
  };
}
function j(t) {
  const e = b(0, t, Math.max(1, Math.round(t * 100))), n = (m) => e.map((c) => [c * 278, W(c)[m]]), o = W(t), s = (t * 278).toFixed(1), r = (o.expected + o.reality) / 2, i = Math.max(11, (o.reality - o.expected) / 2), l = (m) => ({
    x: (t * 278 + 9).toFixed(1),
    y: (m + 5).toFixed(1)
  });
  return {
    say: t < 0.24 ? "What you expect and what happens match." : t < 0.6 ? "Reality drops, your expectation doesn’t. The gap hurts." : "Expect only what you can influence, and the gap closes.",
    parts: {
      gap: { d: `${T([...n("expected"), ...n("reality").reverse()])}Z` },
      expected: { d: T(n("expected")) },
      reality: { d: T(n("reality")) },
      now: { d: `M${s} ${o.expected.toFixed(1)}V${o.reality.toFixed(1)}` },
      "expected-end": { cx: s, cy: o.expected.toFixed(1) },
      "reality-end": { cx: s, cy: o.reality.toFixed(1) },
      "expected-name": l(r - i),
      "reality-name": l(r + i),
      opens: { opacity: L(t, 0.24, 0.24 + 0.06).toFixed(2) },
      closes: { opacity: L(t, 0.6, 0.6 + 0.06).toFixed(2) }
    }
  };
}
const O = [1, 24, 168, 730, 8760, 175200], I = ["Health", "Family", "Friends", "Home", "Work", "Money", "Play"], w = 3, $ = 300, R = 252, k = 0.16, q = 0.42, G = 0.62, Z = 0.9;
function z(t) {
  const e = g(t) * (O.length - 1), n = Math.min(Math.floor(e), O.length - 2);
  return O[n] * (O[n + 1] / O[n]) ** (e - n);
}
function B(t) {
  const e = [
    ["year", 8760],
    ["month", 730],
    ["week", 168],
    ["day", 24],
    ["hour", 1]
  ];
  for (const [n, o] of e) {
    const s = t / o;
    if (Math.abs(s - 1) < 0.01) return `${n === "hour" ? "an" : "a"} ${n}`;
    if (s >= 1.5) return `${Math.round(s)} ${n}s`;
  }
  return `${Math.round(t * 6) * 10} minutes`;
}
function S(t) {
  const e = Math.sin(t * 127.1 + 3.7) * 43758.5453;
  return (e - Math.floor(e)) * 2 - 1;
}
function J(t) {
  const e = Math.floor(t), n = t - e;
  return S(e) + (S(e + 1) - S(e)) * n * n * (3 - 2 * n);
}
function K(t, e, n) {
  let o = 0;
  for (let s = 0; s < 13; s++) {
    const r = 3 ** (s - 1), i = Math.log(r / e) + 2.2;
    o += Math.exp(-i * i * 0.5) * J(t / r + s * 17.5 + n * 391);
  }
  return o;
}
function C(t, e) {
  return Math.exp(-((Math.abs(t) / e) ** 1.2));
}
function Q(t, e, n) {
  const o = Math.min(1, Math.log(e) / Math.log(2190)) ** 2;
  let s = 0;
  for (let r = 1; r < 11; r++) {
    const i = 3 ** r, l = i / e, m = g(l * 20 - 1) * g(2 - l * 4);
    if (!m) continue;
    const c = i * 5, h = Math.round(t / c);
    for (let d = h - 1; d <= h + 1; d++) {
      const f = n * 977, E = (d + 0.35 * S(d * 3 + r * 101 + f)) * c;
      if (S(d * 7 + r * 53 + f) < -0.3) continue;
      const M = 0.85 + 0.3 * S(d * 5 + r * 31 + f);
      s = Math.max(s, m * M * l ** 0.3 * C(t - E, 0.17 * i));
    }
  }
  return o * s;
}
function U(t) {
  return 1 - L(t, k, q) + L(t, G, Z);
}
function X(t) {
  const e = U(t), n = z(e), o = R / I.length ** e, s = (y) => R / 2 + (y - w - 0.5) * o, r = 0.119 * 0.14 ** e, i = 0.3 ** e, l = Math.min(0.5, r * 2.6), m = (y, a, A) => {
    const p = y * n, v = a === w ? g(Math.abs(y) / l - 1) : 1, u = Math.max(v * Q(p, n, a), A ? i * C(y, r) : 0), F = (0.015 + 0.04 * e) * K(p, n, a);
    return [(y + 0.5) * $, s(a) + o * (0.86 - 0.8 * u - F)];
  }, c = {};
  I.forEach((y, a) => {
    const A = s(a) + o / 2, p = s(a) < R && s(a) + o > 0, v = a === w ? [...b(-0.5, -l, 80), ...b(-l, l, 60), ...b(l, 0.5, 80)] : b(-0.5, 0.5, 180);
    c[`line-${a}`] = { d: p ? T(v.map((u) => m(u, a, a === w))) : "" }, c[`name-${a}`] = {
      y: (A + 5).toFixed(1),
      opacity: g(Math.min(A, R - A) / 10 - 0.2).toFixed(2)
    };
  });
  const h = b(-l, l, 60).map((y) => m(y, w, !0)), d = b(l, -l, 30).map((y) => m(y, w, !1)), f = $ / 2 - 1.5, E = f * (15 / f) ** e, M = Math.max(1.5, s(w)), x = B(n / 2);
  return {
    say: t < k ? "Most days you see years, and your whole life." : t < q ? "Anxiety hits. The years drop out of view, and so do the other topics." : t < G ? "Now one bad hour at home is all you can see." : "Zoom out. The same hour is one small bump.",
    parts: {
      ...c,
      area: { d: `${T([...h, ...d])}Z` },
      problem: { d: T(h) },
      box: {
        x: ($ / 2 - E).toFixed(1),
        y: M.toFixed(1),
        width: (2 * E).toFixed(1),
        height: (R - 2 * M).toFixed(1)
      },
      before: { text: `${x} ago` },
      after: { text: `in ${x}` }
    }
  };
}
function _(t, e, n) {
  const o = t.querySelector("svg"), s = t.querySelector(".anx-say"), r = t.querySelector("button"), i = t.querySelector("input");
  if (!o || !s || !r || !i || t.classList.contains("is-live")) return;
  const l = new Map(Array.from(t.querySelectorAll("[data-part]"), (u) => [u.getAttribute("data-part"), u])), m = window.matchMedia("(prefers-reduced-motion: reduce)");
  let c = 0, h = !1, d = !1, f = !1, E = 0, M;
  const x = (u) => {
    c = g(u);
    const F = n(c);
    for (const [N, V] of Object.entries(F.parts)) {
      const P = l.get(N);
      for (const [H, D] of Object.entries(V))
        H === "text" ? P && (P.textContent = D) : P?.setAttribute(H, D);
    }
    s.textContent !== F.say && (s.textContent = F.say), i.value = String(Math.round(c * 100)), i.setAttribute("aria-valuetext", F.say);
  }, y = (u) => {
    x(c + Math.min(u - (M ?? u), 100) / 1e3 / e), M = u, c >= 1 ? a(!1) : E = requestAnimationFrame(y);
  }, a = (u) => {
    h = u, cancelAnimationFrame(E), M = void 0, h && f && (E = requestAnimationFrame(y)), r.textContent = h ? "Pause" : c >= 1 ? "Play again" : "Play";
  }, A = () => {
    r.hidden = m.matches, m.matches && (d = !0, x(1), a(!1));
  };
  r.addEventListener("click", () => {
    d = !0, f = !0, !h && c >= 1 && x(0), a(!h);
  }), i.addEventListener("input", () => {
    d = !0, x(Number(i.value) / 100), a(!1);
  });
  let p = { at: c, playing: h, started: d };
  i.addEventListener("pointerdown", () => {
    p = { at: c, playing: h, started: d };
  }), i.addEventListener("pointercancel", () => {
    d = p.started, x(p.at), a(p.playing);
  }), m.addEventListener("change", A);
  let v = 1;
  window.addEventListener("beforeprint", () => {
    v = c, x(1);
  }), window.addEventListener("afterprint", () => x(v)), x(0), a(!1), A(), t.classList.add("is-live"), new IntersectionObserver(
    ([u]) => {
      f = u.isIntersecting, f && !d && (d = !0, h = !0), a(h);
    },
    { threshold: 0.6 }
  ).observe(o);
}
function Y(t = document) {
  for (const e of Array.from(t.querySelectorAll("[data-anxiety]")))
    e.dataset.anxiety === "gap" ? _(e, 13, j) : _(e, 17, X);
}
export {
  j as gapFrame,
  W as gapLevels,
  Y as setupAnxietyAnimations,
  B as timeLabel,
  X as viewFrame,
  U as viewWidth,
  z as windowHours
};
//# sourceMappingURL=anxiety-animations.js.map
