function i(t) {
  const r = t.querySelector("input[type=range]"), s = Array.from(t.querySelectorAll("[data-picture]"));
  if (!r || s.length < 2) return;
  const a = Array.from(t.querySelectorAll("[data-end]")), o = () => {
    const e = Number(r.value);
    s.forEach((n, c) => {
      n.classList.toggle("is-off", c !== e);
    });
    for (const n of a) n.classList.toggle("is-shown", Number(n.dataset.end) === e);
    r.setAttribute("aria-valuetext", s[e].dataset.picture ?? "");
  };
  r.addEventListener("input", o);
  for (const e of a)
    e.addEventListener("click", () => {
      r.value = e.dataset.end ?? "0", o();
    });
  for (const e of s) e.hidden = !1;
  t.classList.add("is-live"), o();
}
for (const t of Array.from(document.querySelectorAll("[data-picture-slider]")))
  i(t);
export {
  i as setupPictureSlider
};
//# sourceMappingURL=picture-slider.js.map
