const x = [1, 24, 168, 730, 8760, 175200], E = x.length - 1, P = 2190, H = 3.5, C = 0.45;
function _(e) {
  const t = Math.min(Math.max(e, 0), E), a = Math.min(Math.floor(t), E - 1);
  return x[a] * (x[a + 1] / x[a]) ** (t - a);
}
function V(e) {
  const t = [
    ["year", 8760],
    ["month", 730],
    ["week", 168],
    ["day", 24],
    ["hour", 1]
  ];
  for (const [a, s] of t) {
    const n = e / s;
    if (Math.abs(n - 1) < 0.01) return `${a === "hour" ? "an" : "a"} ${a}`;
    if (n > 1.9) return `${Math.round(n)} ${a}s`;
  }
  return "an hour";
}
function I(e, t) {
  return (e / t) ** 0.3;
}
function w(e) {
  return 0.03 + 0.97 * I(1, e);
}
function y(e) {
  const t = Math.sin(e * 127.1 + 3.7) * 43758.5453;
  return (t - Math.floor(t)) * 2 - 1;
}
function W(e) {
  const t = Math.floor(e), a = e - t;
  return y(t) + (y(t + 1) - y(t)) * a * a * (3 - 2 * a);
}
function j(e, t) {
  let a = 0;
  for (let s = 0; s < 13; s++) {
    const n = 3 ** (s - 1), u = Math.log(n / t) + 2.2;
    a += Math.exp(-u * u * 0.5) * W(e / n + s * 17.5);
  }
  return a;
}
function k(e, t) {
  return Math.exp(-((Math.abs(e) / t) ** 1.2));
}
function G(e, t) {
  const a = Math.min(1, Math.log(t) / Math.log(P)) ** 2;
  let s = 0;
  for (let n = 1; n < 11; n++) {
    const u = 3 ** n, $ = u / t, b = Math.min(1, Math.max(0, $ * 40 - 1)) * Math.min(1, Math.max(0, 2 - $ * 4));
    if (!b) continue;
    const c = u * 5, l = Math.round(e / c);
    for (let d = l - 1; d <= l + 1; d++) {
      const p = (d + 0.35 * y(d * 3 + n * 101)) * c;
      if (y(d * 7 + n * 53) < -0.3 || Math.abs(p) < u) continue;
      const f = 0.85 + 0.3 * y(d * 5 + n * 31);
      s = Math.max(s, b * f * I(u, t) * k(e - p, 0.17 * u));
    }
  }
  return a * s;
}
function R(e, t, a, s = 360, n = 1) {
  const u = Math.max(C * w(e), 0.045) * n, $ = Math.log(e) / Math.log(x[E]), b = 0.17 * e ** -0.33, c = 0.7 * b, l = Math.min(0.5, c * 2.6), d = (o, r = !0) => {
    const m = G(o * e, e), M = Math.max(m, r ? u * k(o, c) : 0), v = (0.015 + 0.04 * $) * j(o * e, e);
    return `${((o + 0.5) * t).toFixed(1)} ${(a * (0.86 - 0.8 * M - v)).toFixed(1)}`;
  }, p = (o, r, m, M = !0) => Array.from({ length: m + 1 }, (v, L) => d(o + (r - o) * L / m, M)).join("L"), f = Math.round(s / 3), A = Math.min(0.5, b * 2.6), i = (o) => `${((o + 0.5) * t).toFixed(1)} ${(a * (0.86 - 0.8 * w(e) * k(o, b))).toFixed(1)}`, h = p(-l, l, s / 2);
  let g = "";
  for (const o of [1, 24, 168, 8760]) {
    const r = t * o / e;
    if (r < 5 || r >= t) continue;
    const m = Math.min(12, 2 + r / 8).toFixed(1), M = Math.floor(-t / 2 / r - 0.5) + 1;
    for (let v = M; (v + 0.5) * r < t / 2; v++)
      g += `M${(t / 2 + (v + 0.5) * r).toFixed(1)} ${a}v-${m}`;
  }
  return {
    feared: `M${Array.from({ length: f * 2 + 1 }, (o, r) => i(A * (r / f - 1))).join("L")}`,
    line: `M${l < 0.5 ? `${p(-0.5, -l, f)}L` : ""}${h}${l < 0.5 ? `L${p(l, 0.5, f)}` : ""}`,
    spike: `M${h}`,
    area: `M${h}L${p(l, -l, f, !1)}Z`,
    ticks: g
  };
}
const O = 360, N = 120, Z = 220, B = `
  <div class="tz-view">
    <svg viewBox="0 0 ${O} ${N}" preserveAspectRatio="none" aria-hidden="true">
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
    <input type="range" min="0" max="${E}" step="0.25" value="0" autocomplete="off" aria-labelledby="tz-question">
    <span aria-hidden="true">20 years</span>
  </div>`;
function D(e = document) {
  const t = e.querySelector(".tz"), a = t?.querySelector(".tz-stage");
  if (!t || !a || t.classList.contains("is-live")) return;
  const s = document.createElement("div");
  s.className = "tz-live", s.innerHTML = B;
  const n = s.querySelector("input"), u = s.querySelector(".tz-window"), $ = Array.from(s.querySelectorAll("button")), b = window.matchMedia("(prefers-reduced-motion: reduce)");
  let c = !1, l = [0, 0], d = 0;
  const p = (i, h) => {
    l = [i, h];
    const g = R(_(i), O, N, 360, h);
    for (const o of ["ticks", "feared", "line", "area", "spike"]) {
      const r = s.querySelector(`.tz-${o}`);
      r?.setAttribute("d", g[o]), (o === "area" || o === "spike") && r?.setAttribute("opacity", String(h)), o === "feared" && r?.setAttribute("opacity", String(Math.max(0, 1 - i / 2)));
    }
  }, f = () => {
    const i = Number(n.value);
    i > 0 && (c = !0);
    const h = i > 0 ? 2 : c ? 1 : 0;
    $.forEach((S, z) => {
      S.setAttribute("aria-pressed", String(z === h));
    });
    const g = _(i), o = V(g);
    u.textContent = o;
    const r = Math.round(w(g) * 100);
    n.setAttribute(
      "aria-valuetext",
      i > 0 ? `${o}: the problem is ${r}% as tall as it was up close` : `${o}: ${c ? "the actual problem, less than half as tall as anticipated" : "the anticipated problem fills the view"}`
    );
    const m = c ? 1 : 0;
    if (cancelAnimationFrame(d), b.matches) {
      p(i, m);
      return;
    }
    const [M, v] = l, L = Z * (1 + 2 * Math.min(1, Math.abs(i - M) / H));
    let T;
    const q = (S) => {
      T ??= S;
      const z = Math.min((S - T) / L, 1), F = 1 - (1 - z) ** 2;
      p(M + (i - M) * F, v + (m - v) * F), z < 1 && (d = requestAnimationFrame(q));
    };
    d = requestAnimationFrame(q);
  };
  $.forEach((i, h) => {
    i.addEventListener("click", () => {
      c = h > 0, n.value = String(h === 2 ? H : 0), f();
    });
  }), n.addEventListener("input", f);
  let A = { value: n.value, happened: c };
  n.addEventListener("pointerdown", () => {
    A = { value: n.value, happened: c };
  }), n.addEventListener("pointercancel", () => {
    n.value = A.value, c = A.happened, f();
  }), p(0, 0), f(), a.append(s), t.classList.add("is-live");
}
export {
  R as draw,
  D as setupTimeZoom,
  w as spikeShare,
  _ as windowHours,
  V as windowLabel
};
//# sourceMappingURL=time-zoom.js.map
