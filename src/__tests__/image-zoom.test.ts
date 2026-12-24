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
});
