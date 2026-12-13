function E(n, e = window.location) {
  return `${e.origin}${e.pathname}#${n.id}`;
}
function L(n, e = document) {
  const t = n.startsWith("#") ? n.slice(1) : n;
  if (!t) return null;
  const i = e.getElementById(t);
  return i instanceof HTMLVideoElement && i.hasAttribute("data-den-video") ? i : null;
}
async function _(n) {
  try {
    await n.play();
  } catch (e) {
    if (e?.name !== "NotAllowedError") throw e;
    n.muted = !0, await n.play();
  }
}
function y(n = navigator) {
  if (typeof n.share != "function") return !1;
  const e = n.userAgent;
  return /Mobi|Android|iPhone|iPad|iPod/i.test(e) || /Macintosh/.test(e) && n.maxTouchPoints > 1;
}
async function A(n, e) {
  const t = e.defaultView?.navigator;
  if (t?.clipboard?.writeText)
    try {
      await t.clipboard.writeText(n);
      return;
    } catch {
    }
  const i = e.createElement("textarea");
  i.value = n, i.setAttribute("readonly", ""), i.style.position = "fixed", i.style.opacity = "0", e.body.appendChild(i), i.select();
  const s = e.execCommand("copy");
  if (i.remove(), !s) throw new Error("copy failed");
}
function w(n, e) {
  let t = n.querySelector(".den-video-toast");
  t || (t = n.createElement("div"), t.className = "den-video-toast", t.setAttribute("role", "status"), t.setAttribute("aria-live", "polite"), n.body.appendChild(t)), t.textContent = e, t.classList.add("is-visible");
  const i = n.defaultView ?? window;
  i.clearTimeout(Number(t.dataset.timer)), t.dataset.timer = String(i.setTimeout(() => t?.classList.remove("is-visible"), 1800));
}
function k(n, e, t = document) {
  const i = n.dataset.denBlurb?.trim();
  return { title: n.dataset.denTitle || t.title, ...i ? { text: i } : {}, url: e };
}
async function v(n, e, t = document) {
  const i = t.defaultView ?? window;
  if (y(i.navigator))
    try {
      return await i.navigator.share(n), "shared";
    } catch (s) {
      if (s?.name === "AbortError") return "shared";
      console.log("📱 Share sheet failed, copying the link instead", s);
    }
  try {
    await A(e, t), w(t, "Link copied");
  } catch (s) {
    console.error("📋 Couldn't copy the Den link", s), w(t, "Couldn't copy the link");
  }
  return "copied";
}
async function T(n, e = document) {
  const t = E(n, (e.defaultView ?? window).location);
  return v(k(n, t, e), t, e);
}
function F(n = document, e = window) {
  n.querySelectorAll("[data-den-video-share]").forEach((i) => {
    const s = n.getElementById(i.dataset.denVideoShare ?? "");
    s instanceof HTMLVideoElement && i.addEventListener("click", () => {
      T(s, n);
    });
  });
  const t = () => {
    const i = L(e.location.hash, n);
    i && _(i).catch((s) => console.warn("🎬 Couldn't start the linked Den video", s));
  };
  e.addEventListener("hashchange", t), t();
}
const D = 40;
function x(n) {
  return !!n.img;
}
function m(n) {
  return x(n) ? n.panels.length : n.panels.length - 1;
}
function p(n, e) {
  return x(n) && e === n.panels.length;
}
function g(n) {
  return n.label ?? `#${n.num} — ${n.title}`;
}
function I(n) {
  return n.label ?? `The Den ${g(n)}`;
}
function q(n, e = document, t = window.location) {
  const i = `${t.origin}${t.pathname}`, s = e.getElementById(`strip-${n.num}`);
  return s ? `${i}#${s.id}` : i;
}
class $ {
  constructor(e = document, t = window) {
    this.doc = e, this.browserWindow = t, this.active = null, this.closeTimer = null, this.currentLayer = 0, this.dotsFor = null, this.elements = null, this.imageLayers = [], this.imageToken = 0, this.initialized = !1, this.manifest = /* @__PURE__ */ new Map(), this.opener = null, this.preloaded = /* @__PURE__ */ new Set(), this.shareImage = null, this.reduceMotion = this.browserWindow.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? !1;
  }
  initialize() {
    if (this.initialized) return !0;
    const e = this.doc.getElementById("den-manifest"), t = this.findElements();
    if (!e || !t) return !1;
    const i = this.readManifest(e.textContent ?? "");
    return i ? (this.elements = t, i.forEach((s) => this.manifest.set(String(s.num), s)), this.bindStripOpeners(), this.bindControls(), this.initialized = !0, !0) : !1;
  }
  findElements() {
    const e = this.doc.getElementById("den-lightbox");
    if (!e) return null;
    const t = e.querySelector(".den-lightbox__dialog"), i = e.querySelector(".den-lightbox__stage"), s = e.querySelector(".den-lightbox__title"), o = e.querySelector(".den-lightbox__close"), r = e.querySelector(".den-lightbox__previous"), a = e.querySelector(".den-lightbox__next"), c = e.querySelector(".den-lightbox__image-shell"), u = e.querySelector(".den-lightbox__tap-previous"), h = e.querySelector(".den-lightbox__tap-next"), l = e.querySelector(".den-lightbox__counter"), d = e.querySelector(".den-lightbox__dots"), f = e.querySelector(".den-lightbox__date"), b = e.querySelector(".den-lightbox__receipts"), S = e.querySelector(".den-lightbox__share");
    return !t || !i || !s || !o || !r || !a || !c || !u || !h || !l || !d || !f || !b ? null : {
      lightbox: e,
      dialog: t,
      stage: i,
      title: s,
      closeButton: o,
      previousButton: r,
      nextButton: a,
      imageShell: c,
      tapPrevious: u,
      tapNext: h,
      counter: l,
      dots: d,
      date: f,
      receipts: b,
      share: S
    };
  }
  readManifest(e) {
    try {
      const t = JSON.parse(e);
      return Array.isArray(t) ? t : null;
    } catch (t) {
      return console.warn("⚠️ Den viewer could not read its strip manifest", t), null;
    }
  }
  bindStripOpeners() {
    this.doc.querySelectorAll("[data-den-strip][data-num]").forEach((e) => {
      const t = this.manifest.get(e.dataset.num ?? "");
      t && e.querySelectorAll("[data-den-panel]").forEach((i) => this.bindOpener(t, i));
    }), this.doc.querySelectorAll("[data-den-open][data-den-panel]").forEach((e) => {
      const t = this.manifest.get(e.dataset.denOpen ?? "");
      t && this.bindOpener(t, e);
    });
  }
  bindOpener(e, t) {
    const i = Number(t.dataset.denPanel) - 1;
    !Number.isInteger(i) || i < 0 || i >= e.panels.length || (t instanceof HTMLButtonElement || (t.setAttribute("role", "button"), t.setAttribute("tabindex", "0"), t.setAttribute("aria-haspopup", "dialog"), t.style.cursor = "pointer", t.addEventListener("keydown", (s) => {
      s.key !== "Enter" && s.key !== " " || (s.preventDefault(), this.open(e, i, t));
    })), t.addEventListener("click", () => this.open(e, i, t)));
  }
  buildDots(e) {
    if (!(!this.elements || this.dotsFor === e)) {
      this.dotsFor = e, this.elements.dots.replaceChildren();
      for (let t = 0; t <= m(e); t++) {
        const i = this.doc.createElement("button"), s = p(e, t), o = s ? "Full strip" : e.captions?.[t] ?? `Panel ${t + 1}`;
        i.type = "button", i.className = `den-lightbox__dot${s ? " den-lightbox__dot--all" : ""}`, i.setAttribute("aria-label", o), i.title = o, i.addEventListener("click", () => this.render(t)), this.elements.dots.appendChild(i);
      }
    }
  }
  bindControls() {
    if (!this.elements) return;
    const { closeButton: e, previousButton: t, nextButton: i, tapPrevious: s, tapNext: o, imageShell: r } = this.elements;
    e.addEventListener("click", () => this.close()), this.elements.share?.addEventListener("click", () => {
      this.share();
    }), t.addEventListener("click", () => this.step(-1)), i.addEventListener("click", () => this.step(1));
    let a = 0;
    s.addEventListener("click", () => {
      Date.now() >= a && this.step(-1);
    }), o.addEventListener("click", () => {
      Date.now() >= a && this.step(1);
    });
    let c = 0, u = 0, h = !1;
    r.addEventListener("pointerdown", (l) => {
      c = l.clientX, u = l.clientY, h = !0;
    }), r.addEventListener("pointercancel", () => {
      h = !1;
    }), r.addEventListener("pointerup", (l) => {
      if (!h) return;
      h = !1;
      const d = l.clientX - c, f = l.clientY - u;
      Math.abs(d) <= D || Math.abs(d) <= Math.abs(f) || (a = Date.now() + 400, this.step(d < 0 ? 1 : -1));
    }), this.elements.lightbox.addEventListener("click", (l) => {
      (l.target === this.elements?.lightbox || l.target === this.elements?.dialog || l.target === this.elements?.stage) && this.close();
    }), this.doc.addEventListener("keydown", (l) => this.handleKeydown(l));
  }
  open(e, t, i) {
    this.elements && (this.closeTimer !== null && this.browserWindow.clearTimeout(this.closeTimer), this.opener = i, this.active = { entry: e, step: t }, this.buildDots(e), this.elements.lightbox.hidden = !1, this.doc.documentElement.classList.add("den-lightbox-open"), this.doc.body.classList.add("den-lightbox-open"), this.render(t), this.nextFrame(() => {
      !this.active || !this.elements || (this.elements.lightbox.classList.add("is-open"), this.elements.closeButton.focus({ preventScroll: !0 }));
    }));
  }
  render(e) {
    if (!this.active || !this.elements || e < 0 || e > m(this.active.entry)) return;
    this.active.step = e;
    const { entry: t } = this.active, i = p(t, e), s = i ? g(t) : t.captions?.[e] ?? g(t), o = e === 0, r = e === m(t);
    this.elements.title.textContent = s, this.elements.lightbox.setAttribute("aria-label", `Comic viewer: ${s}`), this.elements.lightbox.dataset.denStrip = String(t.num), this.elements.lightbox.dataset.denStep = i ? "all" : String(e + 1), this.elements.counter.textContent = i ? "full strip" : `panel ${e + 1} of ${t.panels.length}`, this.elements.date.textContent = t.date ?? "", this.elements.previousButton.disabled = o, this.elements.tapPrevious.disabled = o, this.elements.nextButton.disabled = r, this.elements.tapNext.disabled = r, t.receipts_url ? (this.elements.receipts.href = t.receipts_url, this.elements.receipts.hidden = !1) : (this.elements.receipts.removeAttribute("href"), this.elements.receipts.hidden = !0), this.elements.dots.querySelectorAll(".den-lightbox__dot").forEach((a, c) => {
      c === e ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
    }), this.showImage(t, e), this.prepareShareImage(this.shareImageSrc(t, e)), this.preload(t, e - 1), this.preload(t, e + 1);
  }
  /** The full strip when the entry has one, else the panel on screen. */
  shareImageSrc(e, t) {
    return e.img ?? this.fileFor(e, t);
  }
  /** Phones only: fetches the image to share now, because awaiting it after the tap can cost the share sheet. */
  prepareShareImage(e) {
    if (!e || !this.elements?.share || !y(this.browserWindow.navigator) || this.shareImage?.src === e) return;
    const t = { src: e, file: null };
    this.shareImage = t, this.browserWindow.fetch(e).then((i) => i.ok ? i.blob() : null).then((i) => {
      if (!i) return;
      const s = e.split("/").pop()?.split("?")[0] || "den-strip.webp";
      t.file = new File([i], s, { type: i.type || "image/webp" });
    }).catch((i) => console.log("🖼️ Couldn't fetch the Den image to share; sharing the link only", i));
  }
  async share() {
    if (!this.active) return;
    const { entry: e, step: t } = this.active, i = I(e), s = q(e, this.doc, this.browserWindow.location), o = this.browserWindow.navigator, r = this.shareImageSrc(e, t), a = this.shareImage?.src === r ? this.shareImage.file : null, c = a && o.canShare?.({ files: [a] }) ? { files: [a] } : {};
    await v({ title: i, text: i, url: s, ...c }, s, this.doc);
  }
  step(e) {
    if (!this.active) return;
    const t = this.active.step + e;
    t < 0 || t > m(this.active.entry) || this.render(t);
  }
  close() {
    !this.active || !this.elements || (this.active = null, this.imageToken += 1, this.elements.lightbox.classList.remove("is-open"), this.doc.documentElement.classList.remove("den-lightbox-open"), this.doc.body.classList.remove("den-lightbox-open"), this.closeTimer = this.browserWindow.setTimeout(
      () => {
        this.elements && (this.elements.lightbox.hidden = !0, this.opener?.focus({ preventScroll: !0 }));
      },
      this.reduceMotion ? 0 : 180
    ));
  }
  ensureImageLayers() {
    if (!(!this.elements || this.imageLayers.length))
      for (let e = 0; e < 2; e++) {
        const t = this.doc.createElement("img");
        t.className = "den-lightbox__image", t.decoding = "async", this.elements.imageShell.insertBefore(t, this.elements.tapPrevious), this.imageLayers.push(t);
      }
  }
  showImage(e, t) {
    this.ensureImageLayers();
    const i = this.fileFor(e, t);
    if (!i) return;
    const s = this.imageLayers[this.currentLayer], o = s.getAttribute("src") ? 1 - this.currentLayer : this.currentLayer, r = this.imageLayers[o], a = p(e, t), c = ++this.imageToken;
    this.imageLayers.forEach((d) => {
      d.classList.remove("is-current", "is-outgoing"), d.removeAttribute("data-den-current"), d.alt = "";
    }), s.getAttribute("src") && s !== r && s.classList.add("is-outgoing");
    const u = e.label ?? `The Den #${e.num}`, h = e.captions?.[t];
    r.alt = a ? `${u}, full strip` : h ? `${u}: ${h}` : `${u}, panel ${t + 1} of ${e.panels.length}`, r.width = a ? 1600 : 800, r.height = a ? 1600 : 800, r.dataset.denCurrent = "true";
    const l = () => {
      c === this.imageToken && (r.classList.add("is-current"), s.classList.remove("is-outgoing"), this.currentLayer = o);
    };
    r.onload = l, r.setAttribute("src", i), r.complete && r.naturalWidth && l();
  }
  fileFor(e, t) {
    return p(e, t) ? e.img : e.panels[t];
  }
  preload(e, t) {
    if (t < 0 || t > m(e)) return;
    const i = this.fileFor(e, t);
    if (!i || this.preloaded.has(i)) return;
    this.preloaded.add(i);
    const s = this.doc.createElement("img");
    s.src = i;
  }
  handleKeydown(e) {
    if (this.active) {
      if (e.key === "Escape") this.close();
      else if (e.key === "ArrowRight") this.step(1);
      else if (e.key === "ArrowLeft") this.step(-1);
      else if (e.key === "Tab") {
        this.trapFocus(e);
        return;
      } else return;
      e.preventDefault();
    }
  }
  trapFocus(e) {
    if (!this.elements) return;
    const t = Array.from(
      this.elements.lightbox.querySelectorAll(
        'button:not([disabled]):not([tabindex="-1"]), a[href]:not([hidden])'
      )
    ).filter((o) => o.offsetParent !== null);
    if (!t.length) return;
    const i = t[0], s = t[t.length - 1];
    e.shiftKey && this.doc.activeElement === i ? (s.focus(), e.preventDefault()) : !e.shiftKey && this.doc.activeElement === s && (i.focus(), e.preventDefault());
  }
  nextFrame(e) {
    this.browserWindow.requestAnimationFrame ? this.browserWindow.requestAnimationFrame(e) : e();
  }
}
function C(n = document, e = window) {
  const t = new $(n, e);
  return t.initialize() ? t : null;
}
export {
  $ as DenViewerManager,
  q as denStripPermalink,
  F as setupDenVideos,
  C as setupDenViewer
};
//# sourceMappingURL=den-viewer.js.map
