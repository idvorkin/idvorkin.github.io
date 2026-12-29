// ABOUTME: Products from the Amazon include on its own test page, and the keyboards post which uses it.
// ABOUTME: Amazon's pictures are the real ones: it answers a missing picture with a single pixel, not with an error.
import { type Page, expect, test } from "./base-test";

async function openWithout(page: Page, path: string, dropped: (host: string) => boolean) {
  await page.route(
    (url) => dropped(url.hostname),
    (route) => route.abort(),
  );
  await page.goto(path, { waitUntil: "domcontentloaded" });
}

test("the Amazon include links every product with its own ASIN and the affiliate tag", async ({ page }) => {
  await openWithout(page, "/test/include-amazon", (host) => host !== "localhost");

  await test.step("every link has an ASIN, the tag, and opens a tab of its own", async () => {
    const links = await page.locator(".amazon-link").evaluateAll((all) =>
      (all as HTMLAnchorElement[]).map(({ dataset, href, target, rel }) => ({
        asin: dataset.asin,
        href,
        target,
        rel,
      })),
    );
    expect(links.length).toBeGreaterThanOrEqual(5);
    for (const link of links) {
      expect(link).toEqual({
        asin: expect.stringMatching(/^[A-Z0-9]{10}$/),
        href: `https://www.amazon.com/dp/${link.asin}?tag=ighe-20`,
        target: "_blank",
        rel: "noopener",
      });
    }
  });

  await test.step("three ASINs in one include are three products in one row", async () => {
    const row = page.locator(".amazon-products").nth(1).locator(".amazon-link").filter({ visible: true });
    const asins = await row.evaluateAll((links) => links.map((link) => link.getAttribute("data-asin")));
    expect(asins).toEqual(["B07ZWK2TQT", "B01JA6HG88", "B0FGN9GC2G"]);
  });
});

test("the keyboards post has its warning, three keyboards and two photos", async ({ page }) => {
  test.setTimeout(90_000);
  const needed = ["localhost", "m.media-amazon.com", "images-na.ssl-images-amazon.com"];
  await openWithout(page, "/keyboard", (host) => !needed.includes(host));

  await test.step("it shows a warning that starts with CRITICAL", async () => {
    await expect(page.locator(".alert-warning").filter({ visible: true })).toHaveText(/^\s*CRITICAL/);
  });

  await test.step("both photos are there once, each with a description", async () => {
    const descriptions = await page.evaluate(() =>
      ["/ipaste/main/20260125_091437.webp", "/dual_keyboard.jpg"].map((photo) =>
        [...document.images].filter((image) => image.src.endsWith(photo)).map((image) => image.alt),
      ),
    );
    expect(descriptions).toEqual([[expect.stringMatching(/\w/)], [expect.stringMatching(/\w/)]]);
  });

  await test.step("the picture of each keyboard loads from Amazon", async () => {
    const pictures = () =>
      page
        .locator(".amazon-link")
        .evaluateAll((links) =>
          links.map((link) => [link.getAttribute("data-asin"), (link.querySelector("img")?.naturalWidth ?? 0) > 1]),
        );
    await expect.poll(pictures, { timeout: 20_000 }).toEqual([
      ["B0FGN9GC2G", true],
      ["B01JA6HG88", true],
      ["B07ZWK2TQT", true],
    ]);
  });
});
