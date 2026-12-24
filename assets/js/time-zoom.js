const v = [1, 24, 168, 730, 8760, 175200], z = v.length - 1;
function y(e) {
  const t = Math.min(Math.max(e, 0), z), n = Math.min(Math.floor(t), z - 1);
  return v[n] * (v[n + 1] / v[n]) ** (t - n);
}
function b(e) {
  const t = [
    ["year", 8760],
    ["month", 730],
    ["week", 168],
    ["day", 24],
    ["hour", 1]
  ];
  for (const [n, o] of t) {
    const a = e / o;
    if (Math.abs(a - 1) < 0.01) return `${n === "hour" ? "an" : "a"} ${n}`;
    if (a > 1.9) return `${Math.round(a)} ${n}s`;
  }
  return "an hour";
}
function S(e) {
  return e ** -0.2;
}
function w(e) {
  const t = Math.sin(e * 127.1 + 3.7) * 43758.5453;
  return (t - Math.floor(t)) * 2 - 1;
}
function A(e) {
  const t = Math.floor(e), n = e - t;
  return w(t) + (w(t + 1) - w(t)) * n * n * (3 - 2 * n);
}
function q(e, t) {
  let n = 0;
  for (let o = 0; o < 13; o++) {
    const a = 3 ** (o - 1), p = Math.log(a / t) + 2.2;
    n += Math.exp(-p * p * 0.5) * A(e / a + o * 17.5);
  }
  return n;
}
function T(e, t, n, o = 120) {
  const a = S(e), p = Math.log(e) / Math.log(v[z]), $ = 0.17 * e ** -0.33, i = Math.min(0.5, $ * 2.6), M = (r, s = !0) => {
    const l = s ? a * Math.exp(-((Math.abs(r) / $) ** 1.2)) : 0, d = (0.015 + 0.075 * p) * q(r * e, e);
    return `${((r + 0.5) * t).toFixed(1)} ${(n * (0.82 - 0.76 * l - d)).toFixed(1)}`;
  }, u = (r, s, l, d = !0) => Array.from({ length: l + 1 }, (h, g) => M(r + (s - r) * g / l, d)).join("L"), f = Math.round(o / 3), m = u(-i, i, o / 2);
  let c = "";
  for (const r of [1, 24, 168, 8760]) {
    const s = t * r / e;
    if (s < 5 || s >= t) continue;
    const l = Math.min(12, 2 + s / 8).toFixed(1), d = Math.floor(-t / 2 / s - 0.5) + 1;
    for (let h = d; (h + 0.5) * s < t / 2; h++)
      c += `M${(t / 2 + (h + 0.5) * s).toFixed(1)} ${n}v-${l}`;
  }
  return {
    line: `M${i < 0.5 ? `${u(-0.5, -i, f)}L` : ""}${m}${i < 0.5 ? `L${u(i, 0.5, f)}` : ""}`,
    spike: `M${m}`,
    area: `M${m}L${u(i, -i, f, !1)}Z`,
    ticks: c
  };
}
const x = 360, E = 120, F = 220, H = `
  <div class="tz-view">
    <svg viewBox="0 0 ${x} ${E}" preserveAspectRatio="none" aria-hidden="true">
      <path class="tz-ticks"/><path class="tz-line"/><path class="tz-area"/><path class="tz-spike"/>
    </svg>
    <span class="tz-window" aria-hidden="true"></span>
  </div>
  <div class="tz-control">
    <span aria-hidden="true">an hour</span>
    <input type="range" min="0" max="${z}" step="0.25" value="0" autocomplete="off" aria-labelledby="tz-question">
    <span aria-hidden="true">20 years</span>
  </div>`;
function _(e = document) {
  const t = e.querySelector(".tz"), n = t?.querySelector(".tz-stage");
  if (!t || !n || t.classList.contains("is-live")) return;
  const o = document.createElement("div");
  o.className = "tz-live", o.innerHTML = H;
  const a = o.querySelector("input"), p = o.querySelector(".tz-window"), $ = window.matchMedia("(prefers-reduced-motion: reduce)");
  let i = 0, M = 0;
  const u = (c) => {
    i = c;
    const r = T(y(c), x, E);
    for (const s of ["ticks", "line", "area", "spike"])
      o.querySelector(`.tz-${s}`)?.setAttribute("d", r[s]);
  }, f = () => {
    const c = Number(a.value), r = y(c), s = b(r);
    p.textContent = s;
    const l = Math.round(S(r) * 100);
    if (a.setAttribute(
      "aria-valuetext",
      l === 100 ? `${s}: the spike fills the view` : `${s}: the spike is ${l}% as tall`
    ), cancelAnimationFrame(M), $.matches) {
      u(c);
      return;
    }
    const d = i;
    let h;
    const g = (L) => {
      h ??= L;
      const k = Math.min((L - h) / F, 1);
      u(d + (c - d) * (1 - (1 - k) ** 2)), k < 1 && (M = requestAnimationFrame(g));
    };
    M = requestAnimationFrame(g);
  };
  a.addEventListener("input", f);
  let m = a.value;
  a.addEventListener("pointerdown", () => {
    m = a.value;
  }), a.addEventListener("pointercancel", () => {
    a.value = m, f();
  }), u(0), f(), n.append(o), t.classList.add("is-live");
}
export {
  T as draw,
  _ as setupTimeZoom,
  S as spikeShare,
  y as windowHours,
  b as windowLabel
};
//# sourceMappingURL=time-zoom.js.map
