// ABOUTME: The home page as a reader uses it: its three lists, folding Featured, searching, and the ways to a post.
// ABOUTME: Runs with the real search index; how a query is matched and ranked is in search.test.ts.
import { expect as baseExpect, test } from "./base-test";

// Every step waits for a real search or a page load, which a full processor can hold up for longer than the usual 5 s.
const expect = baseExpect.configure({ timeout: 20_000 });

test("the home page lists posts, folds Featured and searches", async ({ page }) => {
  test.setTimeout(90_000);
  // The page needs jQuery; nothing else from other sites matters here.
  await page.context().route(
    (url) => !["localhost", "code.jquery.com"].includes(url.hostname),
    (route) => route.abort(),
  );
  let releaseTitles = () => {};
  const titlesReleased = new Promise<void>((resolve) => {
    releaseTitles = resolve;
  });
  await page.route("**/search-titles.json", async (route) => {
    await titlesReleased;
    await route.continue();
  });

  const searchBox = page.getByPlaceholder("Search Igor's Blog, or browse featured/recent/random posts below...");
  const heading = page.locator("#featured-section h3");
  const fold = page.locator("#featured-collapse-btn");
  const viewAll = page.getByRole("link", { name: "View all" });
  const refresh = page.getByRole("link", { name: "Refresh" });
  // Placeholders like "Searching..." are drawn in the same boxes, so only links count as posts.
  const mainList = page.locator("#featured-results");
  const mainPosts = mainList.locator("a");
  const recentPosts = page.locator("#recent-results a");
  const randomPosts = page.locator("#random-results a");

  const expectFolded = async () => {
    await expect(mainList).toBeHidden();
    await expect(fold).toHaveText("Expand +");
    await expect(fold).toHaveAttribute("title", "Expand section");
  };
  const expectUnfolded = async () => {
    await expect(mainList).toBeVisible();
    await expect(fold).toHaveText("Collapse −");
    await expect(fold).toHaveAttribute("title", "Collapse section");
  };
  const expectThreeLists = async () => {
    await expect(page.locator(".section-header h3")).toHaveText(["Featured", "Recent", "Random"]);
    await expect(mainPosts).toHaveCount(3);
    await expect(recentPosts).toHaveCount(4);
    await expect(randomPosts).toHaveCount(4);
    for (const list of [mainPosts, recentPosts, randomPosts]) await expect(list.first()).toBeVisible();
  };

  await test.step("shows the search box and three lists", async () => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(searchBox).toBeVisible();
    await expectThreeLists();
    await expect(viewAll).toBeVisible();
    await expect(refresh).toBeVisible();
  });

  await test.step("the Collapse link has the color of the links beside the other headings", async () => {
    const [collapse, ...others] = await page
      .locator(".section-header .action-link")
      .evaluateAll((links) => links.map((link) => getComputedStyle(link).color));
    expect(others).toEqual([collapse, collapse]);
  });

  await test.step("Refresh brings four other random posts", async () => {
    const before = await randomPosts.allTextContents();
    await refresh.click();
    await expect(randomPosts).not.toHaveText(before);
    await expect(randomPosts).toHaveCount(4);
  });

  await test.step("an answer that comes after the box was cleared is not drawn", async () => {
    const titlesAsked = page.waitForRequest("**/search-titles.json");
    await searchBox.fill("kettlebell");
    await titlesAsked;
    await searchBox.clear();
    await expect(mainPosts).toHaveCount(3);
    releaseTitles();
    // The same search again, in the page's own module: when it has its answer, the first one has too.
    await page.evaluate('import("/assets/js/index.js").then((site) => site.searchBlog("kettlebell"))');
    await expect(mainList.locator('a[href="/eulogy"]')).toBeVisible();
    await expect(mainList.locator('a[href*="kettlebell"]')).toHaveCount(0);
  });

  await test.step("Collapse folds and unfolds Featured, by mouse and by keyboard", async () => {
    await fold.click();
    await expectFolded();
    await fold.click();
    await expectUnfolded();
    await fold.focus();
    await expect(fold).toBeFocused();
    await page.keyboard.press("Enter");
    await expectFolded();
    await page.keyboard.press("Enter");
    await expectUnfolded();
  });

  await test.step("a search while Featured is folded takes over the page, and clearing it folds Featured again", async () => {
    await fold.click();
    await searchBox.fill("eulogy");
    await expect(heading).toHaveText("Search Results");
    await expect(mainPosts.first()).toBeVisible();
    await expect(page.locator("#recent-section")).toBeHidden();
    await expect(page.locator("#random-section")).toBeHidden();
    await searchBox.clear();
    await expect(heading).toHaveText("Featured");
    await expect(mainPosts).toHaveCount(3);
    await expectFolded();
    await fold.click();
  });

  await test.step("a misspelled word finds its post", async () => {
    await searchBox.fill("ketlebell");
    await expect(mainList.locator('a[href*="kettlebell"]').first()).toBeVisible();
  });

  await test.step("a pinned search has its posts first, in their order", async () => {
    await searchBox.fill("time off");
    await expect(mainPosts.nth(0)).toHaveAttribute("href", "/timeoff");
    await expect(mainPosts.nth(1)).toHaveAttribute("href", "/timeoff-next");
  });

  await test.step("a search without an answer says so", async () => {
    // Without the quotes the engine matches beginnings of words.
    await searchBox.fill('"qzxvjw wkjqp"');
    await expect(mainList).toContainText("No results found");
  });

  await test.step("clearing the search brings the three lists back", async () => {
    await searchBox.clear();
    await expectThreeLists();
  });

  await test.step("Ctrl-click on a title opens a tab and leaves the home page open", async () => {
    const opened = page.context().waitForEvent("page");
    await mainList.locator('a[href="/eulogy"]').click({ modifiers: ["ControlOrMeta"] });
    const tab = await opened;
    await expect(tab).toHaveURL("/eulogy");
    await tab.close();
    // Long enough for a home page that had left as well to be gone.
    await searchBox.fill("eulogy");
    await expect(heading).toHaveText("Search Results");
    await expect(page).toHaveURL("/");
  });

  await test.step("folded Featured stays folded after a reload, when its posts have come", async () => {
    await searchBox.clear();
    await fold.click();
    await page.setViewportSize({ width: 375, height: 667 });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(mainPosts).toHaveCount(3);
    await expectFolded();
  });

  await test.step("unfolded Featured stays unfolded after a reload, with everything visible on a phone", async () => {
    await fold.click();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(mainPosts).toHaveCount(3);
    await expectUnfolded();
    await expect(searchBox).toBeVisible();
    await expect(page.locator("#recent-results")).toBeVisible();
    await expect(page.locator("#random-results")).toBeVisible();
  });

  await test.step("View all goes to the recently modified posts", async () => {
    await viewAll.click();
    await expect(page).toHaveURL("/recent");
    await expect(page.getByRole("heading", { name: "Recently Modified Content" })).toBeVisible();
  });
});
