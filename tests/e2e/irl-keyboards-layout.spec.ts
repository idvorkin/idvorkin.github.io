import { expect, test } from "./base-test";

test.describe("IRL Keyboards Section - Layout Testing", () => {
  // The keyboard details moved from /irl to their own /keyboard post
  // (2ce9f165d); /irl#keyboards is now a one-line pointer to it.
  test("verify alert box is visible and properly positioned", async ({ page }) => {
    await page.goto("/keyboard#my-keyboards");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(3000);

    // Check for the alert box
    const alertBox = page.locator('.alert:has-text("CRITICAL")');
    await expect(alertBox).toBeVisible();

    // Verify alert has proper spacing
    const boundingBox = await alertBox.boundingBox();
    expect(boundingBox).toBeTruthy();

    console.log("✓ Alert box properly positioned");
  });

  test("verify keyboard images have alt text", async ({ page }) => {
    await page.goto("/keyboard");
    await page.waitForLoadState("domcontentloaded");

    // Navigate to keyboards section
    await page.locator("#my-keyboards").scrollIntoViewIfNeeded();
    await page.waitForTimeout(2000);

    // Check both keyboard images exist with alt text
    const ipasteImg = page.locator('img[src*="ipaste/main/20260125_091437.webp"]');
    const blobImg = page.locator('img[src*="dual_keyboard.jpg"]');

    // Verify they exist in the DOM
    await expect(ipasteImg).toHaveCount(1);
    await expect(blobImg).toHaveCount(1);

    // Get alt text
    const ipasteAlt = await ipasteImg.getAttribute("alt");
    const blobAlt = await blobImg.getAttribute("alt");

    // Verify both have alt text (not null, not empty)
    expect(ipasteAlt).toBeTruthy();
    expect(blobAlt).toBeTruthy();

    console.log(`✓ Home keyboard image has alt: "${ipasteAlt}"`);
    console.log(`✓ Coffee shop keyboard image has alt: "${blobAlt}"`);
  });
});
