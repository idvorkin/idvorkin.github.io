// ABOUTME: The sunburst of /todo_enjoy and the ways to a section: a link with a #fragment, and a click in the chart.
// ABOUTME: Real chart, real scrolling. Which label means which heading, and when a correction stops, is in vitest.
import { type Page, expect, test } from "./base-test";

/** A correction may still be to come while the page stands 40 px off, so this waits for the end of it.
 *  The page corrects itself for up to 12 s after a slow load (MAX_LIFETIME_MS in src/scroll-to-hash.ts). */
async function expectAtTheTop(page: Page, id: string) {
  const distance = () =>
    page.locator(id).evaluate(async (heading) => {
      const before = scrollY;
      await new Promise((resolve) => setTimeout(resolve, 100));
      return scrollY === before ? Math.abs(heading.getBoundingClientRect().top) : Number.POSITIVE_INFINITY;
    });
  await expect.poll(distance, { timeout: 15_000 }).toBeLessThanOrEqual(2);
}

/** Opens a link to a section and waits for what grows above it after the browser's own jump. */
async function openSection(page: Page, id: string) {
  await page.goto(`/todo_enjoy${id}`, { waitUntil: "domcontentloaded" });
  await expect(page.locator("#sunburst .slice").first()).toBeVisible();
  await expect(page.getByText("Will be replaced by")).toHaveCount(0);
}

test("links and clicks in the sunburst end at their section", async ({ page }) => {
  test.setTimeout(90_000);
  // The chart is Plotly's, the page needs jQuery, and Bootstrap's style makes every jump a slow one.
  const needed = ["localhost", "cdn.plot.ly", "code.jquery.com", "cdn.jsdelivr.net"];
  await page.route(
    (url) => !needed.includes(url.hostname),
    (route) => route.abort(),
  );
  // The random posts above the headings come while the browser is on its way down: what they add, it misses.
  await page.route("**/back-links.json", async (route) => {
    await page.waitForFunction(() => scrollY > 0);
    await route.continue();
  });
  const label = (name: string) => page.locator("#sunburst text", { hasText: name });
  // The slice lies over its label, so a click there is a click on the slice.
  const clickSlice = (name: string) => label(name).click({ force: true });

  await test.step("a link to #emotional ends at that heading, although the page grows above it", async () => {
    await openSection(page, "#emotional");
    await expectAtTheTop(page, "#emotional");
  });

  await test.step("a click on a parent zooms into it and leaves the page where it is", async () => {
    await page.mouse.wheel(0, -10_000);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await clickSlice("Health");
    await expect(label("General")).toHaveCount(0);
    const [chart, name] = [await page.locator("#sunburst").boundingBox(), await label("Health").boundingBox()];
    if (!chart || !name) throw new Error("the chart or its middle is not drawn");
    expect(Math.abs(name.x + name.width / 2 - chart.x - chart.width / 2)).toBeLessThan(5);
    expect(Math.abs(name.y + name.height / 2 - chart.y - chart.height / 2)).toBeLessThan(5);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page).toHaveURL("/todo_enjoy#emotional");
  });

  await test.step("a click on a leaf goes to its heading and puts it in the address", async () => {
    await clickSlice("Physical");
    await expectAtTheTop(page, "#physical");
    await expect(page).toHaveURL("/todo_enjoy#physical");
  });

  await test.step("that address, opened anew, ends there too", async () => {
    await page.goto("about:blank");
    await openSection(page, "#physical");
    await expectAtTheTop(page, "#physical");
  });
});
