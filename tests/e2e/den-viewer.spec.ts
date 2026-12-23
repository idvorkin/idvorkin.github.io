// ABOUTME: Verifies the Den panel lightbox on the rendered /the-den page.
// ABOUTME: Covers direct panel opening, full-strip completion, boundaries, closing, and the Share button.

import { type Page, expect, test } from "./base-test";

async function openDen(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
  await page.goto("/the-den");
  await page.waitForLoadState("networkidle");
}

test.describe("The Den panel viewer", () => {
  test("opens strip 7 at panel 4 and finishes on the full strip", async ({ page }) => {
    await openDen(page, 390);
    await page.locator('[data-den-strip][data-num="7"] [data-den-panel="4"]').click();

    const lightbox = page.locator("#den-lightbox");
    await expect(lightbox).toHaveClass(/is-open/);
    await expect(lightbox).toHaveAttribute("data-den-strip", "7");
    await expect(lightbox).toHaveAttribute("data-den-step", "4");
    await expect(lightbox.locator(".den-lightbox__counter")).toHaveText("panel 4 of 4");
    await expect(lightbox.locator('.den-lightbox__image[data-den-current="true"]')).toHaveAttribute(
      "src",
      "/images/den/den-007-p4.webp",
    );

    await lightbox.locator(".den-lightbox__tap-next").click({ force: true });

    await expect(lightbox).toHaveAttribute("data-den-step", "all");
    await expect(lightbox.locator(".den-lightbox__counter")).toHaveText("full strip");
    await expect(lightbox.locator('.den-lightbox__dot--all[aria-current="true"]')).toHaveCount(1);
    await expect(lightbox.locator('.den-lightbox__image[data-den-current="true"]')).toHaveAttribute(
      "src",
      "/images/den/den-007.webp",
    );
    await expect(lightbox.locator(".den-lightbox__next")).toBeDisabled();
  });

  test("supports phone edge taps and swipes without crossing strips", async ({ page }) => {
    await openDen(page, 390);
    await page.locator('[data-den-strip][data-num="7"] [data-den-panel="1"]').click();
    const lightbox = page.locator("#den-lightbox");
    const imageShell = lightbox.locator(".den-lightbox__image-shell");

    await expect(page.locator("html")).toHaveClass(/den-lightbox-open/);
    await expect(page.locator("body")).toHaveClass(/den-lightbox-open/);
    await lightbox.locator(".den-lightbox__tap-next").click({ force: true });
    await expect(lightbox).toHaveAttribute("data-den-step", "2");

    await imageShell.dispatchEvent("pointerdown", { clientX: 300, clientY: 300 });
    await imageShell.dispatchEvent("pointerup", { clientX: 200, clientY: 300 });
    await expect(lightbox).toHaveAttribute("data-den-step", "3");

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(lightbox).toHaveAttribute("data-den-strip", "7");
    await expect(lightbox).toHaveAttribute("data-den-step", "all");
  });

  test("the image takes long-press and right-click, while swipes and quick taps still step", async ({ page }) => {
    await openDen(page, 390);
    await page.locator('[data-den-strip][data-num="7"] [data-den-panel="2"]').click();
    const lightbox = page.locator("#den-lightbox");
    const image = lightbox.locator('.den-lightbox__image[data-den-current="true"]');
    await expect(image).toHaveClass(/is-current/);

    // Every point on the image hits the img itself, so the browser offers Copy / Save image.
    const hits = await page.evaluate(() => {
      const shell = document.querySelector(".den-lightbox__image-shell") as HTMLElement;
      const r = shell.getBoundingClientRect();
      return [0.15, 0.5, 0.85].map((f) => {
        const hit = document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2) as HTMLElement;
        return hit.dataset.denCurrent === "true" && getComputedStyle(hit).pointerEvents !== "none";
      });
    });
    expect(hits).toEqual([true, true, true]);
    expect(await image.evaluate((img) => getComputedStyle(img).getPropertyValue("-webkit-touch-callout"))).not.toBe(
      "none",
    );
    const menuAllowed = await image.evaluate((img) => {
      const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
      img.dispatchEvent(menu);
      return !menu.defaultPrevented;
    });
    expect(menuAllowed).toBe(true);

    const box = await image.boundingBox();
    if (!box) throw new Error("no image box");
    const y = box.y + box.height / 2;

    // A held, still press on the right third neither steps nor closes.
    await page.mouse.move(box.x + box.width * 0.85, y);
    await page.mouse.down();
    await page.waitForTimeout(700);
    await page.mouse.up();
    await expect(lightbox).toHaveAttribute("data-den-step", "2");
    await expect(lightbox).toHaveClass(/is-open/);

    // A real swipe left on the image goes forward, a swipe right comes back.
    await page.mouse.move(box.x + box.width * 0.7, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, y, { steps: 5 });
    await page.mouse.up();
    await expect(lightbox).toHaveAttribute("data-den-step", "3");
    await page.waitForTimeout(450);
    await page.mouse.move(box.x + box.width * 0.2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, y, { steps: 5 });
    await page.mouse.up();
    await expect(lightbox).toHaveAttribute("data-den-step", "2");

    // A quick tap on the right third still steps.
    await page.waitForTimeout(450);
    await page.mouse.click(box.x + box.width * 0.85, y);
    await expect(lightbox).toHaveAttribute("data-den-step", "3");
  });

  test("traps focus on desktop and restores it when closed", async ({ page }) => {
    await openDen(page, 1280);
    const opener = page.locator('[data-den-strip][data-num="7"] [data-den-panel="4"]');
    await opener.click();
    const lightbox = page.locator("#den-lightbox");

    await expect(lightbox.locator(".den-lightbox__close")).toBeFocused();
    await lightbox.locator(".den-lightbox__next").click();
    await expect(lightbox).toHaveAttribute("data-den-step", "all");
    await lightbox.locator(".den-lightbox__previous").click();
    await expect(lightbox).toHaveAttribute("data-den-step", "4");
    await lightbox.locator(".den-lightbox__close").focus();
    await page.keyboard.press("Shift+Tab");
    await expect(lightbox.locator(".den-lightbox__receipts")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(lightbox.locator(".den-lightbox__close")).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(lightbox).toBeHidden();
    await expect(opener).toBeFocused();
    await expect(page.locator("html")).not.toHaveClass(/den-lightbox-open/);
    await expect(page.locator("body")).not.toHaveClass(/den-lightbox-open/);
  });

  test("the Share button on desktop copies the strip's #strip-N link and says Link copied", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await openDen(page, 1280);
    await page.locator('[data-den-strip][data-num="7"] [data-den-panel="4"]').click();
    const share = page.locator("#den-lightbox .den-lightbox__share");

    // Keyboard reachable: Tab from the last dot lands on Share, and Enter shares.
    await page.locator("#den-lightbox .den-lightbox__dot--all").focus();
    await page.keyboard.press("Tab");
    await expect(share).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.locator(".den-video-toast")).toHaveText("Link copied");
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(link).toBe("https://tinyurl.com/igor-blog/?path=the-den%23strip-7");
    await expect(page.locator("#strip-7")).toHaveAttribute("data-num", "7");
    await expect(page.locator("#den-lightbox")).toHaveClass(/is-open/);
  });

  test.describe("on a phone", () => {
    test.use({
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
      viewport: { width: 390, height: 844 },
    });

    test("the Share button sends the strip image, title and link to the share sheet", async ({ page }) => {
      await page.addInitScript(() => {
        const shared: { title?: string; text?: string; url?: string; files?: { name: string; type: string }[] }[] = [];
        (window as unknown as { __shared: typeof shared }).__shared = shared;
        Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
        Object.defineProperty(navigator, "share", {
          configurable: true,
          value: (data: ShareData) => {
            const files = data.files?.map((file) => ({ name: file.name, type: file.type }));
            shared.push({ title: data.title, text: data.text, url: data.url, files });
            return Promise.resolve();
          },
        });
      });
      await page.goto("/the-den");
      await page.waitForLoadState("networkidle");
      // The viewer fetches the image to share when it opens, before the tap.
      const prepared = page.waitForResponse(
        (r) => r.url().endsWith("/images/den/den-007.webp") && r.request().resourceType() === "fetch",
      );
      await page.locator('[data-den-strip][data-num="7"] [data-den-panel="1"]').click();
      await (await prepared).finished();
      await page.waitForTimeout(200);

      const share = page.locator("#den-lightbox .den-lightbox__share");
      await expect(share).toBeVisible();
      const box = await share.boundingBox();
      expect(box && box.height >= 44 && box.width >= 44).toBe(true);
      await share.click();

      await expect
        .poll(() => page.evaluate(() => (window as unknown as { __shared: unknown[] }).__shared))
        .toEqual([
          {
            title: "The Den #7 — Before AI / After AI",
            text: "The Den #7 — Before AI / After AI",
            url: "https://tinyurl.com/igor-blog/?path=the-den%23strip-7",
            files: [{ name: "den-007.webp", type: "image/webp" }],
          },
        ]);
      await expect(page.locator(".den-video-toast")).toHaveCount(0);
    });
  });

  test("redirects the removed demo URL to the main page", async ({ page }) => {
    await page.goto("/den-viewer");
    await expect(page).toHaveURL(/\/the-den$/);
  });
});
