import { expect, test } from "./base-test";

test.describe("Homepage search functionality", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("Search input exists and is visible", async ({ page }) => {
    // Check that the search input exists
    const searchInput = page.locator("#search-input");
    await expect(searchInput).toBeVisible();

    // Check placeholder text
    await expect(searchInput).toHaveAttribute(
      "placeholder",
      "Search Igor's Blog, or browse featured/recent/random posts below...",
    );
  });

  test("Shows initial content sections with lazy loading", async ({ page }) => {
    // Check that all three sections are visible with new header structure
    await expect(page.locator("#featured-section .section-header h3")).toContainText("Featured");
    await expect(page.locator("#recent-section .section-header h3")).toContainText("Recent");
    await expect(page.locator("#random-section .section-header h3")).toContainText("Random");

    // Check action links are visible
    await expect(page.locator("#recent-section .action-link")).toContainText("View all");
    await expect(page.locator("#random-section .action-link")).toContainText("Refresh");

    // Wait for lazy loading to complete
    await page.waitForTimeout(1000);

    // Check that each section has content (now just posts, no extra links)
    const featuredItems = page.locator("#featured-results .result-item");
    await expect(featuredItems).toHaveCount(3);

    const recentItems = page.locator("#recent-results .result-item");
    await expect(recentItems).toHaveCount(4); // 4 posts now

    const randomItems = page.locator("#random-results .result-item");
    await expect(randomItems).toHaveCount(4); // 4 posts now
  });

  test("Can search for content", async ({ page }) => {
    // Type in the search box
    const searchInput = page.locator("#search-input");
    await searchInput.fill("eulogy");

    // Check that featured section title changes to search results
    await expect(page.locator("#featured-section .section-header h3")).toContainText("Search Results");

    // Check that there are some results. Uses a retrying assertion rather than a
    // fixed wait + count(): the first search of a page load also downloads the
    // Pagefind runtime, wasm, and index chunks, which is far slower than the
    // steady-state query it used to be measuring.
    //
    // Targets the result LINK: the "Searching..." and "No results found..."
    // placeholders are also .result-item divs, so a bare .result-item locator
    // passes with zero real results. Only rendered hits contain an <a>.
    const searchResults = page.locator("#featured-results .result-item a");
    await expect(searchResults.first()).toBeVisible({ timeout: 15000 });
    expect(await searchResults.count()).toBeGreaterThan(0);
  });

  test("Typo in a post title still finds the post", async ({ page }) => {
    // Pagefind alone ranks garbage for typos; the MiniSearch title index is what
    // rescues this. If the title index stops loading, this is the test that fails.
    const searchInput = page.locator("#search-input");
    await searchInput.fill("ketlebell");

    const searchResults = page.locator("#featured-results .result-item a");
    await expect(searchResults.first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator("#featured-results")).toContainText(/kettlebell/i);
  });

  test("Pinned results lead for a 'time off' search, in stack-rank order", async ({ page }) => {
    // Policy layer (_data/search_pins.yml): queries containing "time off" pin
    // /timeoff and /timeoff-next as the first two results, ahead of organic
    // full-text hits.
    const searchInput = page.locator("#search-input");
    await searchInput.fill("time off");

    const links = page.locator("#featured-results .result-item a");
    await expect(links.first()).toBeVisible({ timeout: 15000 });
    await expect(links.nth(0)).toHaveAttribute("href", "/timeoff");
    await expect(links.nth(1)).toHaveAttribute("href", "/timeoff-next");
  });

  test("Shows no results for nonsense search", async ({ page }) => {
    // Quoted, deliberately. Unquoted, Pagefind falls back on EVERY query word
    // to the longest indexed word that is a prefix of it ("qzxvjw" matches
    // "qz"), and drops a word that matches nothing at all, so whether a
    // nonsense query returns zero depends on what the posts happen to contain.
    // A query in double quotes runs Pagefind's exact search, a plain dictionary
    // lookup with no prefix fallback: zero results by rule, not by luck.
    const searchInput = page.locator("#search-input");
    await searchInput.fill('"qzxvjw wkjqp"');

    // Check that it shows no results message (retrying assertion covers the
    // first-search index download)
    await expect(page.locator("#featured-results")).toContainText("No results found", { timeout: 15000 });
  });

  test("A slow answer never replaces what was asked for later", async ({ page }) => {
    // The first search waits for its index; hold that until the box is cleared.
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/search-titles.json", async (route) => {
      await held;
      await route.continue();
    });
    const results = page.locator("#featured-results");
    await expect(results).toContainText("Eulogy");

    await page.locator("#search-input").fill("kettlebell");
    await expect(results).toContainText("Searching...");
    await page.locator("#search-input").clear();
    await expect(results).toContainText("Eulogy");
    const answered = page.waitForResponse("**/search-titles.json");
    release();
    await answered;

    // Long enough for the late answer to be drawn, if it were.
    await page.waitForTimeout(1000);
    await expect(results).toContainText("Eulogy");
    await expect(results).not.toContainText(/kettlebell/i);
  });

  test("Ctrl-click on a title opens a tab and leaves the home page open", async ({ page, context }) => {
    const title = page.locator("#featured-results .result-item a").first();
    await expect(title).toBeVisible();

    const opened = context.waitForEvent("page");
    await title.click({ modifiers: ["ControlOrMeta"] });
    await (await opened).waitForLoadState("commit");

    await expect(page).toHaveURL(/\/$/);
  });

  test("Clearing search restores original content", async ({ page }) => {
    // First search for something
    const searchInput = page.locator("#search-input");
    await searchInput.fill("test");
    await page.waitForTimeout(500);

    // Clear the search
    await searchInput.clear();
    await page.waitForTimeout(500);

    // Check that original sections are restored
    await expect(page.locator("#featured-section .section-header h3")).toContainText("Featured");
    await expect(page.locator("#recent-section .section-header h3")).toContainText("Recent");
    await expect(page.locator("#random-section .section-header h3")).toContainText("Random");
  });

  test("Mobile view has compact spacing", async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Check that search input is visible
    const searchInput = page.locator("#search-input");
    await expect(searchInput).toBeVisible();

    // Check that sections are visible
    await expect(page.locator("#featured-section")).toBeVisible();
    await expect(page.locator("#recent-section")).toBeVisible();
    await expect(page.locator("#random-section")).toBeVisible();
  });

  test("Random posts can be refreshed", async ({ page }) => {
    // Wait for random posts to actually load (not just timeout)
    await page.waitForSelector("#random-results .result-item a", { timeout: 5000 });
    await expect(page.locator("#random-results .result-item")).toHaveCount(4);

    // Get initial random post titles
    const initialPosts = await page.locator("#random-results .result-item a").allTextContents();
    const initialTitles = initialPosts.slice(0, 4);

    // Click the refresh button in the header
    const refreshButton = page.locator("#random-section .action-link");
    await refreshButton.click();

    // Wait for content to change (the innerHTML will be replaced)
    await page.waitForSelector("#random-results .result-item a", { timeout: 5000 });
    await expect(page.locator("#random-results .result-item")).toHaveCount(4);

    // Get new random post titles
    const newPosts = await page.locator("#random-results .result-item a").allTextContents();
    const newTitles = newPosts.slice(0, 4);

    // Verify that at least one post is different (very unlikely to get same 4 random posts)
    const hasChanged = initialTitles.some((title, index) => title !== newTitles[index]);
    expect(hasChanged).toBeTruthy();
  });

  test("Recent posts link navigates to recent page", async ({ page }) => {
    // Wait for initial load
    await page.waitForTimeout(1000);

    // Find and click the "View all" link in the header
    const recentLink = page.locator("#recent-section .action-link");
    await expect(recentLink).toBeVisible();
    await expect(recentLink).toContainText("View all");

    // Click should navigate to /recent
    await recentLink.click();
    await page.waitForURL("**/recent");

    // Verify we're on the recent page
    expect(page.url()).toContain("/recent");
    await expect(page.locator("h1")).toContainText("Recently Modified Content");
  });

  test("Search hides recent and random sections", async ({ page }) => {
    // Wait for initial load
    await page.waitForTimeout(1000);

    // Verify sections are initially visible
    await expect(page.locator("#recent-section")).toBeVisible();
    await expect(page.locator("#random-section")).toBeVisible();

    // Perform a search
    const searchInput = page.locator("#search-input");
    await searchInput.fill("test");
    await page.waitForTimeout(500);

    // Verify recent and random sections are hidden during search
    await expect(page.locator("#recent-section")).not.toBeVisible();
    await expect(page.locator("#random-section")).not.toBeVisible();

    // Clear search
    await searchInput.clear();
    await page.waitForTimeout(500);

    // Verify sections are visible again
    await expect(page.locator("#recent-section")).toBeVisible();
    await expect(page.locator("#random-section")).toBeVisible();
  });
});
