// ABOUTME: Runs inside a page and counts the words and buttons a person can see under a CSS selector.
// ABOUTME: Knows nothing of the blog, so other projects can copy it; the counting rules are in README.md beside it.

window.countScreen = (selector) => {
  const PRESS = [
    "button, a[href], area[href], summary, select",
    ...["button", "submit", "reset", "checkbox", "radio", "file", "range", "image", "color"].map(
      (type) => `input[type=${type}]`
    ),
    ...["button", "link", "checkbox", "radio", "switch", "tab", "option", "combobox", "slider", "treeitem"].map(
      (role) => `[role=${role}]`
    ),
    "[role^=menuitem]",
  ].join(", ");
  const NOT_PAINTED = "script, style, noscript, template, title, select, textarea, svg, canvas, video, audio, iframe, object";

  const clean = (text) => (text || "").replace(/\s+/g, " ").trim();
  const isWord = (piece) => /[\p{L}\p{N}]/u.test(piece);
  const wordsIn = (text) => clean(text).split(" ").filter(isWord);
  const parentOf = (el) => el.assignedSlot || el.parentElement || (el.getRootNode() instanceof ShadowRoot ? el.getRootNode().host : null);
  const insideButton = (el) => {
    for (let a = parentOf(el); a; a = parentOf(a)) if (a.matches(PRESS)) return true;
    return false;
  };

  const shown = (el) => {
    // checkVisibility answers false for display: contents, whose children are painted all the same.
    while (el && getComputedStyle(el).display === "contents") el = parentOf(el);
    return !!el && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const seeThroughText = (style) => {
    const none = (color) => /^rgba\(.*, 0\)$/.test(color);
    return none(style.webkitTextFillColor) && !/text/.test(style.webkitBackgroundClip || style.backgroundClip);
  };

  // Whether any of `rects` (boxes of `el` or its text) is left once every box around it has cut its share.
  const survives = (el, rects) => {
    let left = [...rects].map((r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom }));
    const keep = () => {
      left = left.filter((r) => r.r - r.l > 1 && r.b - r.t > 1);
    };
    keep();
    // An absolute box is not cut by the static boxes between it and the box it is placed in.
    let skipsStatic = false;
    let fixed = false;
    for (let a = el; a && left.length && !fixed; a = parentOf(a)) {
      const style = getComputedStyle(a);
      if (/^inset\((50|100)%\)$/.test(style.clipPath) || /^rect\((0px|1px),? (0px|1px),? (0px|1px),? (0px|1px)\)$/.test(style.clip)) return false;
      const root = a === document.body || a === document.documentElement;
      if (!root && !(skipsStatic && style.position === "static") && !/^(inline|contents)$/.test(style.display)) {
        const box = a.getBoundingClientRect();
        for (const [near, far, start, end, overflow, scrolled] of [
          ["l", "r", box.left, box.right, style.overflowX, a.scrollLeft],
          ["t", "b", box.top, box.bottom, style.overflowY, a.scrollTop],
        ]) {
          if (/hidden|clip/.test(overflow))
            left = left.map((r) => ({ ...r, [near]: Math.max(r[near], start), [far]: Math.min(r[far], end) }));
          // Scrolling can bring it into the scroller's own box, so from here out that box stands for it.
          if (/auto|scroll/.test(overflow))
            left = left.filter((r) => r[far] + scrolled > start).map((r) => ({ ...r, [near]: start, [far]: end }));
        }
        keep();
      }
      fixed = style.position === "fixed";
      if (style.position === "absolute") skipsStatic = true;
      else if (style.position !== "static") skipsStatic = false;
    }
    // The page scrolls down and right only; a fixed box does not scroll at all.
    return left.some((r) =>
      fixed ? r.r > 0 && r.b > 0 && r.l < innerWidth && r.t < innerHeight : r.r + scrollX > 0 && r.b + scrollY > 0
    );
  };
  const seen = (el) => shown(el) && survives(el, [el.getBoundingClientRect()]);

  const texts = [];
  const buttons = [];
  const addText = (text) => {
    if (wordsIn(text).length) texts.push(clean(text));
  };
  const nameOf = (el) => clean(el.getAttribute("aria-label") || el.innerText || el.labels?.[0]?.innerText || el.value || el.title) || "(no name)";

  const readText = (node) => {
    const el = parentOf(node) || node.parentNode.host;
    // Neither a closed <details> nor a shadow host paints its own loose text, though both are painted themselves.
    if (node.parentElement?.matches("details:not([open])") || (node.parentElement?.shadowRoot && !node.assignedSlot)) return;
    if (!clean(node.data) || el.closest(NOT_PAINTED) || !shown(el) || seeThroughText(getComputedStyle(el))) return;
    const range = document.createRange();
    const visible = [...node.data.matchAll(/\S+/g)].filter((word) => {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      return survives(el, range.getClientRects());
    });
    addText(visible.map((word) => word[0]).join(" "));
  };
  const readField = (el) => {
    if (el.matches("select")) for (const option of el.multiple || el.size > 1 ? el.options : el.selectedOptions) addText(option.text);
    else if (el.matches("input[type=submit], input[type=reset]")) addText(el.value || el.type);
    else if (el.matches("input[type=button]")) addText(el.value);
    else if (el.matches("input[type=password]")) addText(el.value ? "" : el.placeholder);
    else if (el.matches("textarea, input") && !el.matches(PRESS)) addText(el.value || el.placeholder);
  };
  const readPseudo = (el, which) => {
    const style = getComputedStyle(el, which);
    const text = /^"(.*)"$/.exec(style.content);
    if (!text || style.display === "none" || style.visibility !== "visible" || style.opacity === "0") return;
    addText(text[1]);
  };

  const walk = (node) => {
    if (node.nodeType === Node.TEXT_NODE) return readText(node);
    if (node.nodeType === Node.ELEMENT_NODE) {
      if (seen(node)) {
        if (node.matches(PRESS) && !insideButton(node)) buttons.push(nameOf(node));
        readField(node);
        readPseudo(node, "::before");
      }
      if (node.shadowRoot) walk(node.shadowRoot);
    }
    node.childNodes.forEach(walk);
    if (node.nodeType === Node.ELEMENT_NODE && seen(node)) readPseudo(node, "::after");
  };

  const roots = [...document.querySelectorAll(selector)];
  roots.filter((el) => !roots.some((other) => other !== el && other.contains(el))).forEach(walk);
  return { words: texts.reduce((sum, text) => sum + wordsIn(text).length, 0), buttons: buttons.length, texts, names: buttons };
};
