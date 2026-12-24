import { expect, test } from "./base-test";

test.describe("Auto-generated Sunburst", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/test-auto-sunburst");
  });

  test("Sunburst is generated from DOM structure", async ({ page }) => {
    // Wait for the sunburst to be rendered
    await page.waitForSelector("#sunburst svg", { timeout: 5000 });

    // Check that the sunburst contains the expected structure
    const sunburstText = await page.locator("#sunburst text").allTextContents();

    // Should contain the root "Test Topics"
    expect(sunburstText.some((text) => text.includes("Test Topics"))).toBeTruthy();

    // Should contain H2 elements as categories
    expect(sunburstText.some((text) => text.includes("Category A"))).toBeTruthy();
    expect(sunburstText.some((text) => text.includes("Category B"))).toBeTruthy();

    // The sunburst shows maxdepth: 2 by default, so we see root + 2 categories = 3 elements
    expect(sunburstText.length).toBe(3);
  });

  test("Click on the text box shows a prompt from the page", async ({ page }) => {
    // Wait for sunburst to load
    await page.waitForSelector("#sunburst svg", { timeout: 5000 });

    // Get initial text
    const initialText = await page.locator("#sunburst_text").textContent();
    expect(initialText).toContain("Click in any box or circle");

    // Click on the text div itself (which has a click handler)
    await page.locator("#sunburst_text").click();

    // A prompt names a category and one of the items listed under it.
    await expect(page.locator("#sunburst_text")).toHaveText(/^\s*Subcategory [AB][12]: Item \d+\s*$/);
  });

  test("Random prompts are generated for categories", async ({ page }) => {
    // Check that random prompt divs are added after H3 elements
    const promptDivs = await page.locator("h3 + div.alert.alert-primary").count();
    expect(promptDivs).toBeGreaterThan(0);

    // Click on a refresh button to get a new prompt
    const firstPromptDiv = page.locator("h3 + div.alert.alert-primary").first();
    const initialPrompt = await firstPromptDiv.textContent();

    // Click the refresh icon until the prompt changes. Each click draws again
    // from the category's list with replacement, and Subcategory A1 has three
    // items, so a click repeats the prompt a third of the time by design (two
    // tries still failed one run in nine). Clicking for up to 10 s makes a
    // false failure vanishingly rare, while a refresh that never changes the
    // prompt still fails.
    const refreshIcon = firstPromptDiv.locator("span[title='Click for another prompt']");
    await expect
      .poll(
        async () => {
          await refreshIcon.click();
          return firstPromptDiv.textContent();
        },
        { intervals: [100], timeout: 10000 },
      )
      .not.toBe(initialPrompt);
  });
});
