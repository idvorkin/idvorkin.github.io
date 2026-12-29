// ABOUTME: The "p" key between the test sites and the live site: every tab finds its own way back.
// ABOUTME: The live site is always a stand-in answered here, with the served site's own script; nothing reaches the real one.
import { type Page, expect, test } from "./base-test";

const LIVE = "https://idvork.in";
const JQUERY = "https://code.jquery.com/jquery-3.4.1.min.js";
const MOUSETRAP = "https://cdnjs.cloudflare.com/ajax/libs/mousetrap/1.6.3/mousetrap.min.js";
const TINY_PAGE = `<!doctype html><title>Stand-in</title><body><p>Any post</p>
  <script src="${JQUERY}"></script><script src="${MOUSETRAP}"></script><script type="module" src="/assets/js/index.js"></script>`;

const pressP = async (page: Page) => {
  await page.locator("body[data-shortcuts=ready]").waitFor();
  await page.keyboard.press("p");
};

test("p opens the same address on the live site, and there leads back to the tab's own test site", async ({
  context,
  baseURL,
}) => {
  // No server runs on the second port: every page of all three sites is answered below.
  const [first, second] = [baseURL as string, "http://localhost:4998"];
  const here = "/caring/deeply?x=1&y=two#section";
  // Fetched once: eight pages are opened below, and each would wait for two other sites.
  const [siteScript, jquery, mousetrap] = await Promise.all(
    [`${first}/assets/js/index.js`, JQUERY, MOUSETRAP].map((script) => context.request.get(script)),
  );
  await context.route("**/*", (route) => {
    const { href, pathname } = new URL(route.request().url());
    if (route.request().isNavigationRequest()) return route.fulfill({ contentType: "text/html", body: TINY_PAGE });
    if (pathname === "/assets/js/index.js") return route.fulfill({ response: siteScript });
    if (href === JQUERY) return route.fulfill({ response: jquery });
    return href === MOUSETRAP ? route.fulfill({ response: mousetrap }) : route.abort();
  });
  const tabs = { first: await context.newPage(), second: await context.newPage(), byHand: await context.newPage() };

  await test.step("from either test site p keeps path, query and hash, and leaves nothing of ours in the address", async () => {
    for (const [tab, site] of [
      [tabs.first, first],
      [tabs.second, second],
    ] as const) {
      await tab.goto(`${site}${here}`, { waitUntil: "commit" });
      await pressP(tab);
      await expect(tab).toHaveURL(`${LIVE}${here}`);
    }
  });

  await test.step("a live tab opened by hand goes to the test site used last", async () => {
    await tabs.byHand.goto(`${LIVE}/toc`, { waitUntil: "commit" });
    await pressP(tabs.byHand);
    await expect(tabs.byHand).toHaveURL(`${second}/toc`);
  });

  await test.step("the two live tabs each go back to the test site they came from", async () => {
    await pressP(tabs.first);
    await expect(tabs.first).toHaveURL(`${first}${here}`);
    await pressP(tabs.second);
    await expect(tabs.second).toHaveURL(`${second}${here}`);
  });
});

test("p typed in the search box is a letter, and anywhere else on the page it leaves for the live site", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.route(/^https:\/\/(?!code\.jquery|cdnjs\.cloudflare\.com\/ajax\/libs\/mousetrap)/, (route) =>
    route.request().isNavigationRequest() ? route.fulfill({ contentType: "text/html", body: "" }) : route.abort(),
  );
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.locator("body[data-shortcuts=ready]").waitFor();
  const search = page.getByPlaceholder("Search Igor's Blog");
  await search.focus();
  await page.evaluate(() => {
    (window as any).navigation.addEventListener("navigate", () => {
      document.body.dataset.leaving = "yes";
    });
  });
  await page.keyboard.press("p");
  const box = await search.evaluate((input: HTMLInputElement) => [input.value, document.body.dataset.leaving]);
  expect(box).toEqual(["p", undefined]);
  await search.blur();
  await page.keyboard.press("p");
  await expect(page).toHaveURL(/^https:\/\/idvork\.in\//);
});
