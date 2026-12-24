import { type Page, expect, test } from "./base-test";

// Clicking a leaf of the sunburst scrolls the page to that leaf's heading, by
// design (see sunburst-scroll.spec.ts). Before clicking the chart again, bring
// it back into view, or the click lands while the page is scrolling away.
async function showChart(page: Page): Promise<void> {
  await page.evaluate(() =>
    document.getElementById("sunburst")?.scrollIntoView({ block: "center", behavior: "instant" }),
  );
}

test.describe("Things I enjoy page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/todo_enjoy");
    // Plotly draws the chart before the page listens to it; a click in between is lost.
    await page.waitForFunction(
      () =>
        (document.getElementById("sunburst") as unknown as { _ev?: { _events?: Record<string, unknown> } })?._ev
          ?._events?.plotly_click,
    );
  });

  test("Has entertaining in donut chart", async ({ page }) => {
    await expect(page.locator('#sunburst text:has-text("Entertaining")')).toBeVisible();
  });

  test("Click random blog post randomizes", async ({ page }) => {
    const blogPostElement = page.locator("#random-blog-posts");

    // Get the original text
    const originalText = await blogPostElement.textContent();

    // Click the box's padding, not its center: the center is often the random
    // post's own link, and clicking that navigates away instead of re-rolling.
    await blogPostElement.click({ position: { x: 4, y: 4 } });

    // Verify the text changed (retrying: the new post is filled in async)
    await expect(blogPostElement).not.toHaveText(originalText ?? "");
  });

  test("Get different prompt clicking in donut", async ({ page }) => {
    const promptElement = page.locator("#sunburst_text");
    const donutCenter = page.locator(".sunburst text").first();

    // Get the original text
    const originalText = await promptElement.textContent();

    // Click the donut center with force: true
    await donutCenter.click({ force: true });

    await expect(promptElement).not.toHaveText(originalText ?? "");
  });

  test("Click into Entertaining zooms Entertaining, click again zooms out", async ({ page }) => {
    const hobbiesElement = page.locator('#sunburst text:has-text("Entertaining")');
    const donutCenter = page.locator(".sunburst text").first();
    const defaultCenterText = "Invest in";

    // Click on Entertaining with force: true to bypass interception
    await hobbiesElement.click({ force: true });

    // Verify center text changed to Entertaining
    await expect(donutCenter).toContainText("Entertaining");

    // Click again to go back with force: true
    await donutCenter.click({ force: true });

    // Verify center text changed back to default
    await expect(donutCenter).toContainText(defaultCenterText);
  });

  test("Leaf selection doesn't change center text", async ({ page }) => {
    const hobbiesElement = page.locator('#sunburst text:has-text("Entertaining")');
    const jugglingElement = page.locator('#sunburst text:has-text("Juggling")');
    const donutCenter = page.locator(".sunburst text").first();
    const defaultCenterText = "Invest in";

    // Go into hobbies with force: true
    await hobbiesElement.click({ force: true });

    // Verify center text changed to Entertaining
    await expect(donutCenter).toContainText("Entertaining");

    // Click on Juggling with force: true
    await jugglingElement.click({ force: true });

    // Verify center text still shows Entertaining
    await expect(donutCenter).toContainText("Entertaining");

    // Go back to default by clicking center with force: true. Juggling is a
    // leaf, so its click scrolled the page to the Juggling heading.
    await showChart(page);
    await donutCenter.click({ force: true });

    // Verify center text changed back to default
    await expect(donutCenter).toContainText(defaultCenterText);
  });

  test("Clicking the prompt box shows a prompt", async ({ page }) => {
    const prompt = page.locator("#sunburst_text");
    await expect(prompt).toContainText("Click in any box or circle");
    await expect(page.locator('#sunburst text:has-text("Entertaining")')).toBeVisible();

    await prompt.click();

    // A prompt reads "<section>: <what to do>".
    await expect(prompt).toHaveText(/^.+: .+/);
  });
});
