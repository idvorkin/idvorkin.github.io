// ABOUTME: Marks the section being read in the table of contents (desktop sidebar and phone menu).
// ABOUTME: Finds headings by id, so ids that are not valid CSS selectors ("28--one-moment") work too.

import { alignmentErrorPx, targetForHash } from "./scroll-to-hash";

export interface TocSection {
  heading: HTMLElement;
  /** The heading's link in each TOC on the page. */
  links: HTMLElement[];
}

/** A heading this far below where a jump to it would land still counts as reached. */
const REACHED_TOLERANCE_PX = 10;

/** Pairs every heading that a TOC links to with its links, in page order. */
export function findTocSections(doc: Document): TocSection[] {
  const sections = new Map<HTMLElement, TocSection>();
  const links = doc.querySelectorAll<HTMLElement>('.nav-scroll-spy a.nav-link[href^="#"]');
  for (const link of Array.from(links)) {
    const heading = targetForHash(link.getAttribute("href") ?? "", doc);
    if (!heading) continue;
    const section = sections.get(heading) ?? { heading, links: [] };
    section.links.push(link);
    sections.set(heading, section);
  }
  return [...sections.values()];
}

function isDisplayed(element: HTMLElement): boolean {
  const { width, height } = element.getBoundingClientRect();
  return width > 0 || height > 0;
}

/**
 * Index of the section being read: the last one whose heading has reached the top
 * of the window, or the last of all at the bottom of the page. -1 above the first.
 */
export function indexOfCurrentSection(sections: TocSection[], atPageBottom: boolean): number {
  for (let i = sections.length - 1; i >= 0; i--) {
    const { heading } = sections[i];
    if (!isDisplayed(heading)) continue;
    if (atPageBottom || alignmentErrorPx(heading) <= REACHED_TOLERANCE_PX) return i;
  }
  return -1;
}

/** Scrolls a long TOC, and only the TOC, until the link shows. */
function keepInView(link: HTMLElement) {
  const list = link.closest(".toc");
  if (!list) return;
  const linkBox = link.getBoundingClientRect();
  const listBox = list.getBoundingClientRect();
  if (linkBox.top < listBox.top || linkBox.bottom > listBox.bottom) {
    list.scrollTop += linkBox.top - listBox.top - listBox.height / 2;
  }
}

export function highlightCurrentSection(sections: TocSection[], current: number) {
  sections.forEach(({ links }, i) => {
    for (const link of links) link.classList.toggle("active", i === current);
  });
  sections[current]?.links.forEach(keepInView);
}

/** Starts following the reader. Call once the TOCs have their links. */
export function installTocHighlight(win: Window = window) {
  const doc = win.document;
  const sections = findTocSections(doc);
  if (sections.length === 0) return;

  let shown = -1;
  let frame = 0;
  const update = () => {
    frame = 0;
    const atPageBottom = win.scrollY > 0 && win.scrollY + win.innerHeight >= doc.documentElement.scrollHeight - 1;
    const current = indexOfCurrentSection(sections, atPageBottom);
    if (current === shown) return;
    shown = current;
    highlightCurrentSection(sections, current);
  };
  const schedule = () => {
    if (!frame) frame = win.requestAnimationFrame(update);
  };

  win.addEventListener("scroll", schedule, { passive: true });
  win.addEventListener("resize", schedule, { passive: true });
  schedule();
}
