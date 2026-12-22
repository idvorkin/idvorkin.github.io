import { beforeEach, describe, expect, it } from "vitest";
import { findTocSections, highlightCurrentSection, indexOfCurrentSection } from "../toc-highlight";

/** Gives an element a layout box; happy-dom has none of its own. */
function placeAt(element: Element, top: number, height = 30) {
  element.getBoundingClientRect = () => ({ top, bottom: top + height, height, width: 100 }) as DOMRect;
}

function renderPage(ids: string[]) {
  const toc = ids.map((id) => `<li><a class="nav-link dropdown-item" href="#${id}">${id}</a></li>`).join("");
  document.body.innerHTML = `
    <ul id="ui-toc" class="nav-scroll-spy">${toc}</ul>
    <div id="ui-toc-affix" class="nav-scroll-spy">${toc}<a class="go-to-bottom" href="#">Bottom</a></div>
    ${ids.map((id) => `<h2 id="${id}">${id}</h2>`).join("")}`;
}

const heading = (id: string) => document.getElementById(id) as HTMLElement;
const activeLinks = () => [...document.querySelectorAll(".active")].map((link) => link.getAttribute("href"));

describe("findTocSections", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("pairs each heading with its link in every TOC", () => {
    renderPage(["intro", "outro"]);
    const sections = findTocSections(document);
    expect(sections.map((section) => section.heading.id)).toEqual(["intro", "outro"]);
    expect(sections.map((section) => section.links.length)).toEqual([2, 2]);
  });

  it("finds headings whose id is not a valid CSS selector", () => {
    renderPage(["28--one-moment", "50%-off"]);
    expect(findTocSections(document).map((section) => section.heading.id)).toEqual(["28--one-moment", "50%-off"]);
  });

  it("skips links that point at no heading", () => {
    document.body.innerHTML = `
      <ul class="nav-scroll-spy"><a class="nav-link" href="#">Blank</a><a class="nav-link" href="#gone">Gone</a></ul>`;
    expect(findTocSections(document)).toEqual([]);
  });
});

describe("indexOfCurrentSection", () => {
  it("picks the last heading at or above the top of the window", () => {
    renderPage(["a", "b", "c"]);
    placeAt(heading("a"), -500);
    placeAt(heading("b"), 0);
    placeAt(heading("c"), 400);
    expect(indexOfCurrentSection(findTocSections(document), false)).toBe(1);
  });

  it("returns -1 above the first heading and with no headings", () => {
    renderPage(["a"]);
    placeAt(heading("a"), 300);
    expect(indexOfCurrentSection(findTocSections(document), false)).toBe(-1);
    expect(indexOfCurrentSection([], true)).toBe(-1);
  });

  it("picks the last heading at the bottom of the page", () => {
    renderPage(["a", "b"]);
    placeAt(heading("a"), -500);
    placeAt(heading("b"), 400);
    expect(indexOfCurrentSection(findTocSections(document), true)).toBe(1);
  });

  it("ignores headings that are not displayed", () => {
    renderPage(["a", "folded"]);
    placeAt(heading("a"), -500);
    placeAt(heading("folded"), 0, 0);
    heading("folded").getBoundingClientRect = () => ({ top: 0, height: 0, width: 0 }) as DOMRect;
    expect(indexOfCurrentSection(findTocSections(document), false)).toBe(0);
    expect(indexOfCurrentSection(findTocSections(document), true)).toBe(0);
  });
});

describe("highlightCurrentSection", () => {
  it("moves the highlight in both TOCs and clears it above the first heading", () => {
    renderPage(["a", "b"]);
    const sections = findTocSections(document);
    highlightCurrentSection(sections, 0);
    expect(activeLinks()).toEqual(["#a", "#a"]);
    highlightCurrentSection(sections, 1);
    expect(activeLinks()).toEqual(["#b", "#b"]);
    highlightCurrentSection(sections, -1);
    expect(activeLinks()).toEqual([]);
  });
});
