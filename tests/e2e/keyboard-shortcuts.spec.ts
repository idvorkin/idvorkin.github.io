import { expect, test } from "./base-test";

test.describe("Keyboard shortcuts", () => {
  const startPage = "/save-the-soup";

  test.beforeEach(async ({ page }) => {
    await page.goto(startPage);
    await page.locator("body[data-shortcuts=ready]").waitFor();
  });

  test("Help dialog loads with ? key", async ({ page }) => {
    const dialogShown = page.waitForEvent("dialog");
    // Not awaited: the press does not return while the alert is open.
    void page.keyboard.press("?");
    const dialog = await dialogShown;
    expect(dialog.message()).toContain("Try these shortcuts");
    await dialog.accept();
  });

  test("Navigate to ig66 with 6 key", async ({ page }) => {
    // Press the 6 key
    await page.keyboard.press("6");

    // Check that we navigated to ig66
    await expect(page).toHaveURL(/ig66/);
  });

  test("Navigate to /all with 'a' key", async ({ page }) => {
    await page.keyboard.press("a");
    await expect(page).toHaveURL(/\/all\/?$/);
  });

  test("Navigate to /toc with 'm' key", async ({ page }) => {
    await page.keyboard.press("m");
    await expect(page).toHaveURL(/\/toc$/);
  });
});
