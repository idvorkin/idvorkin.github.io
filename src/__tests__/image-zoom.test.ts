import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Each GLightbox listens to every picture, so a second one opens a second,
// invisible sheet that stays over the page after the picture is closed.
describe("enableImageZoom", () => {
  const lightbox = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    lightbox.mockClear();
    (window as any).GLightbox = lightbox;
    document.body.innerHTML = '<main><p><img src="/a.webp" alt="A"></p></main>';
  });
  afterEach(() => vi.useRealTimers());

  it("makes one lightbox per page: load_globals asks for it, the module does not", async () => {
    const { enableImageZoom } = await import("../image-zoom");
    vi.runAllTimers();
    expect(lightbox).not.toHaveBeenCalled();

    enableImageZoom();
    vi.runAllTimers();
    expect(lightbox).toHaveBeenCalledTimes(1);
    expect(document.querySelector("a.glightbox > img")).not.toBeNull();
  });

  it("opens the pictures of every include, also those outside a paragraph", async () => {
    document.body.innerHTML =
      '<div id="content-holder"><div class="screenshots"><figure><img src="/b.webp" alt="B"></figure></div>' +
      '<div class="picture-stack"><img src="/c.webp" alt="C"></div>' +
      '<figure><div class="den-frame"><img src="/d.webp" alt="D"></div></figure></div>';
    const { enableImageZoom } = await import("../image-zoom");
    enableImageZoom();
    vi.runAllTimers();
    expect(document.querySelectorAll("a.glightbox > img")).toHaveLength(2);
  });
});
