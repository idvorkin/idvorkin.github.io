import { expect, test } from "./base-test";

test("a picture opens in one lightbox, and Escape closes it", async ({ page }) => {
  // This page's picture is served by the site itself.
  await page.goto("/hill-climbing");
  const picture = page.locator("#content-holder a.glightbox img").first();
  await expect(picture).toBeVisible();

  await picture.click();
  await expect(page.locator(".glightbox-container")).toHaveCount(1);
  await expect(page.locator(".glightbox-container .gslide.current img")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.locator(".glightbox-container")).toHaveCount(0);
});
