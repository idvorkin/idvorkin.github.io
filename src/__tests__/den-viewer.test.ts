// ABOUTME: Verifies the Den lightbox stays within one strip and ends on its full-strip view.
// ABOUTME: Exercises panel opening, navigation boundaries, metadata, close restoration, and sharing.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type DenStripEntry, DenViewerManager } from "../den-viewer";

const manifest: DenStripEntry[] = [
  {
    num: 7,
    title: "Before AI / After AI",
    date: "September 2, 2026",
    img: "/images/den/den-007.webp",
    alt: "The Den #7",
    receipts_url: "https://gist.github.com/idvorkin-ai-tools/strip-7",
    panels: [
      "/images/den/den-007-p1.webp",
      "/images/den/den-007-p2.webp",
      "/images/den/den-007-p3.webp",
      "/images/den/den-007-p4.webp",
    ],
  },
  {
    num: 6,
    title: "Do a Russian Accent",
    date: "August 30, 2026",
    img: "/images/den/den-006.webp",
    alt: "The Den #6",
    receipts_url: "https://gist.github.com/idvorkin-ai-tools/strip-6",
    panels: [
      "/images/den/den-006-p1.webp",
      "/images/den/den-006-p2.webp",
      "/images/den/den-006-p3.webp",
      "/images/den/den-006-p4.webp",
    ],
  },
  {
    num: "wisdoms",
    title: "12 Japanese Wisdoms",
    label: "12 Japanese Wisdoms",
    panels: ["/images/w/ikigai.webp", "/images/w/kaizen.webp", "/images/w/shoshin.webp"],
    captions: ["1. Ikigai — a reason to get up", "2. Kaizen — small steps, every day", "3. Shoshin — beginner's mind"],
  },
];

function stripMarkup(num: number): string {
  return `
    <figure class="den-strip" id="strip-${num}" data-den-strip data-num="${num}">
      <div class="den-frame">
        ${[1, 2, 3, 4]
          .map((panel) => `<button class="den-hit" type="button" data-den-panel="${panel}">Panel ${panel}</button>`)
          .join("")}
      </div>
    </figure>`;
}

function installMarkup(): void {
  document.body.innerHTML = `
    ${stripMarkup(7)}
    ${stripMarkup(6)}
    <img id="section-kaizen" src="/images/w/kaizen.webp" alt="" data-den-open="wisdoms" data-den-panel="2" />
    <div class="den-lightbox" id="den-lightbox" role="dialog" hidden>
      <div class="den-lightbox__dialog">
        <div class="den-lightbox__title"></div>
        <button class="den-lightbox__close" type="button">Close</button>
        <div class="den-lightbox__stage">
          <button class="den-lightbox__previous" type="button">Previous</button>
          <div class="den-lightbox__image-shell">
            <button class="den-lightbox__tap-previous" type="button" tabindex="-1">Previous</button>
            <button class="den-lightbox__tap-next" type="button" tabindex="-1">Next</button>
          </div>
          <button class="den-lightbox__next" type="button">Next</button>
        </div>
        <div class="den-lightbox__counter"></div>
        <div class="den-lightbox__dots"></div>
        <button class="den-lightbox__share" type="button">Share</button>
        <span class="den-lightbox__date"></span>
        <a class="den-lightbox__receipts" href="#">Receipts</a>
      </div>
    </div>
    <script type="application/json" id="den-manifest">${JSON.stringify(manifest)}</script>`;
}

function element<T extends Element>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing test element: ${selector}`);
  return found;
}

describe("DenViewerManager", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    installMarkup();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({ matches: true }),
    });
  });

  it("opens on the tapped panel, then advances to the full strip", () => {
    const manager = new DenViewerManager(document, window);
    expect(manager.initialize()).toBe(true);

    const panelFour = element<HTMLButtonElement>('[data-num="7"] [data-den-panel="4"]');
    panelFour.click();

    const lightbox = element<HTMLElement>("#den-lightbox");
    const next = element<HTMLButtonElement>(".den-lightbox__next");
    expect(lightbox.dataset.denStrip).toBe("7");
    expect(lightbox.dataset.denStep).toBe("4");
    expect(document.querySelector(".den-lightbox__counter")?.textContent).toBe("panel 4 of 4");
    expect(next.disabled).toBe(false);

    next.click();

    expect(lightbox.dataset.denStrip).toBe("7");
    expect(lightbox.dataset.denStep).toBe("all");
    expect(document.querySelector(".den-lightbox__counter")?.textContent).toBe("full strip");
    expect(next.disabled).toBe(true);
    expect(document.querySelector('.den-lightbox__dot--all[aria-current="true"]')).not.toBeNull();
    expect(document.querySelector<HTMLImageElement>('.den-lightbox__image[data-den-current="true"]')?.src).toContain(
      "/images/den/den-007.webp",
    );
  });

  it("never advances from the full view into another strip", () => {
    const manager = new DenViewerManager(document, window);
    manager.initialize();
    element<HTMLButtonElement>('[data-num="7"] [data-den-panel="4"]').click();

    const next = element<HTMLButtonElement>(".den-lightbox__next");
    next.click();
    next.click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));

    const lightbox = element<HTMLElement>("#den-lightbox");
    expect(lightbox.dataset.denStrip).toBe("7");
    expect(lightbox.dataset.denStep).toBe("all");
    expect(document.querySelector(".den-lightbox__title")?.textContent).toBe("#7 — Before AI / After AI");
  });

  it("returns from the full view to panel four and restores focus on close", () => {
    const manager = new DenViewerManager(document, window);
    manager.initialize();
    const panelFour = element<HTMLButtonElement>('[data-num="7"] [data-den-panel="4"]');
    panelFour.click();

    element<HTMLButtonElement>(".den-lightbox__next").click();
    element<HTMLButtonElement>(".den-lightbox__previous").click();
    expect(document.getElementById("den-lightbox")?.dataset.denStep).toBe("4");

    element<HTMLButtonElement>(".den-lightbox__close").click();
    vi.runAllTimers();
    expect(document.documentElement.classList.contains("den-lightbox-open")).toBe(false);
    expect(document.body.classList.contains("den-lightbox-open")).toBe(false);
    expect(document.getElementById("den-lightbox")?.hidden).toBe(true);
    expect(document.activeElement).toBe(panelFour);
  });

  it("shows the active strip date and receipts link outside the art", () => {
    const manager = new DenViewerManager(document, window);
    manager.initialize();
    element<HTMLButtonElement>('[data-num="7"] [data-den-panel="2"]').click();

    expect(document.querySelector(".den-lightbox__date")?.textContent).toBe("September 2, 2026");
    expect(document.querySelector<HTMLAnchorElement>(".den-lightbox__receipts")?.href).toBe(
      "https://gist.github.com/idvorkin-ai-tools/strip-7",
    );
  });

  it("opens a captioned panel set from an image outside any strip and stops at its last panel", () => {
    const manager = new DenViewerManager(document, window);
    manager.initialize();
    const opener = element<HTMLImageElement>("#section-kaizen");
    expect(opener.getAttribute("role")).toBe("button");
    opener.click();

    const title = () => document.querySelector(".den-lightbox__title")?.textContent;
    const counter = () => document.querySelector(".den-lightbox__counter")?.textContent;
    expect(title()).toBe("2. Kaizen — small steps, every day");
    expect(counter()).toBe("panel 2 of 3");
    expect(document.querySelectorAll(".den-lightbox__dot")).toHaveLength(3);
    expect(document.querySelector(".den-lightbox__dot--all")).toBeNull();
    expect(document.querySelector(".den-lightbox__receipts")?.hasAttribute("hidden")).toBe(true);

    const next = element<HTMLButtonElement>(".den-lightbox__next");
    next.click();
    next.click();
    expect(title()).toBe("3. Shoshin — beginner's mind");
    expect(next.disabled).toBe(true);
    expect(document.querySelector<HTMLImageElement>('.den-lightbox__image[data-den-current="true"]')?.alt).toBe(
      "12 Japanese Wisdoms: 3. Shoshin — beginner's mind",
    );
  });

  it("rebuilds the dots when switching from a panel set back to a strip", () => {
    const manager = new DenViewerManager(document, window);
    manager.initialize();
    element<HTMLImageElement>("#section-kaizen").click();
    element<HTMLButtonElement>(".den-lightbox__close").click();
    vi.runAllTimers();

    element<HTMLButtonElement>('[data-num="6"] [data-den-panel="1"]').click();
    expect(document.querySelectorAll(".den-lightbox__dot")).toHaveLength(5);
    expect(document.querySelector(".den-lightbox__title")?.textContent).toBe("#6 — Do a Russian Accent");
  });

  it("opens a non-button opener from the keyboard", () => {
    const manager = new DenViewerManager(document, window);
    manager.initialize();
    element<HTMLImageElement>("#section-kaizen").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(document.getElementById("den-lightbox")?.hidden).toBe(false);
    expect(document.querySelector(".den-lightbox__counter")?.textContent).toBe("panel 2 of 3");
  });
});

describe("DenViewerManager image gestures", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    installMarkup();
  });

  function openOnPanel(panel: number): { shell: HTMLElement; image: HTMLImageElement; lightbox: HTMLElement } {
    new DenViewerManager(document, window).initialize();
    element<HTMLButtonElement>(`[data-num="7"] [data-den-panel="${panel}"]`).click();
    const shell = element<HTMLElement>(".den-lightbox__image-shell");
    shell.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 300, height: 300, right: 300, bottom: 300 }) as DOMRect;
    return {
      shell,
      image: element<HTMLImageElement>('.den-lightbox__image[data-den-current="true"]'),
      lightbox: element("#den-lightbox"),
    };
  }

  function press(target: Element, x: number, heldMs: number, endX = x): void {
    target.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: x, clientY: 150 }));
    vi.advanceTimersByTime(heldMs);
    target.dispatchEvent(new MouseEvent("pointerup", { bubbles: true, clientX: endX, clientY: 150 }));
    target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: endX, clientY: 150 }));
  }

  it("leaves the image's long-press and right-click menu to the browser", () => {
    const { image, lightbox } = openOnPanel(2);
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    image.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(false);
    expect(image.draggable).toBe(false);

    press(image, 280, 700);
    expect(lightbox.dataset.denStep).toBe("2");
    expect(lightbox.hidden).toBe(false);
  });

  it("steps on a quick tap on the image's outer thirds and not in the middle", () => {
    const { image, lightbox } = openOnPanel(2);
    press(image, 280, 80);
    expect(lightbox.dataset.denStep).toBe("3");
    press(image, 20, 80);
    expect(lightbox.dataset.denStep).toBe("2");
    press(image, 150, 80);
    expect(lightbox.dataset.denStep).toBe("2");
  });

  it("still swipes between panels when the swipe starts on the image", () => {
    const { image, lightbox } = openOnPanel(2);
    press(image, 250, 120, 120);
    expect(lightbox.dataset.denStep).toBe("3");
    press(image, 120, 120, 250);
    expect(lightbox.dataset.denStep).toBe("2");
  });
});

const DESKTOP_UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36";
const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";

function stubNavigator(props: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(props)) {
    Object.defineProperty(window.navigator, key, { value, configurable: true, writable: true });
  }
}

async function settle(): Promise<void> {
  for (let i = 0; i < 10; i++) await Promise.resolve();
}

describe("DenViewerManager share button", () => {
  let fetchImage: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    installMarkup();
    Object.assign(window.location, { pathname: "/the-den", hash: "" });
    fetchImage = vi.fn(async () => ({ ok: true, blob: async () => new Blob(["webp"], { type: "image/webp" }) }));
    vi.stubGlobal("fetch", fetchImage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    stubNavigator({ userAgent: DESKTOP_UA, share: undefined, canShare: undefined, clipboard: undefined });
    Object.assign(window.location, { pathname: "/", hash: "" });
  });

  function openPanel(selector: string): void {
    new DenViewerManager(document, window).initialize();
    element<HTMLElement>(selector).click();
  }

  it("hands a phone's share sheet the full strip image, its title and its permalink", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ userAgent: IPHONE_UA, share, canShare: vi.fn().mockReturnValue(true) });
    openPanel('[data-num="7"] [data-den-panel="2"]');
    await settle();

    element<HTMLButtonElement>(".den-lightbox__share").click();
    await settle();

    expect(fetchImage).toHaveBeenCalledWith("/images/den/den-007.webp");
    expect(share).toHaveBeenCalledTimes(1);
    const data = share.mock.calls[0][0] as ShareData;
    expect(data.title).toBe("The Den #7 — Before AI / After AI");
    expect(data.text).toBe("The Den #7 — Before AI / After AI");
    expect(data.url).toBe("https://tinyurl.com/igor-blog/?path=the-den%23strip-7");
    expect(data.files).toHaveLength(1);
    expect(data.files?.[0].name).toBe("den-007.webp");
    expect(data.files?.[0].type).toBe("image/webp");
  });

  it("shares just the link when the phone can't take the image", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ userAgent: IPHONE_UA, share, canShare: vi.fn().mockReturnValue(false) });
    openPanel('[data-num="6"] [data-den-panel="1"]');
    await settle();

    element<HTMLButtonElement>(".den-lightbox__share").click();
    await settle();

    expect(share).toHaveBeenCalledWith({
      title: "The Den #6 — Do a Russian Accent",
      text: "The Den #6 — Do a Russian Accent",
      url: "https://tinyurl.com/igor-blog/?path=the-den%23strip-6",
    });
  });

  it("shares the panel on screen and the bare page link for a panel set with no strip", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ userAgent: IPHONE_UA, share, canShare: vi.fn().mockReturnValue(true) });
    openPanel("#section-kaizen");
    await settle();

    element<HTMLButtonElement>(".den-lightbox__share").click();
    await settle();

    const data = share.mock.calls[0][0] as ShareData;
    expect(data.title).toBe("12 Japanese Wisdoms");
    expect(data.url).toBe("https://tinyurl.com/igor-blog/?path=the-den");
    expect(data.files?.[0].name).toBe("kaizen.webp");
  });

  it("copies the permalink on a desktop and says Link copied", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubNavigator({ userAgent: DESKTOP_UA, share: undefined, clipboard: { writeText } });
    openPanel('[data-num="7"] [data-den-panel="4"]');

    element<HTMLButtonElement>(".den-lightbox__share").click();
    await settle();

    expect(writeText).toHaveBeenCalledWith("https://tinyurl.com/igor-blog/?path=the-den%23strip-7");
    expect(document.querySelector(".den-video-toast")?.textContent).toBe("Link copied");
    // Only the short link's warm-up; the strip image is for phones.
    expect(fetchImage.mock.calls).toEqual([["https://tinyurl.com/igor-blog/?path=the-den%23strip-7"]]);
  });
});
