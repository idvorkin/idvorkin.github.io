// ABOUTME: The Den's comic viewer on /the-den: strip 7 opened, stepped through, shared and closed.
// ABOUTME: One visit by finger on an iPhone's page, one by mouse and keyboard on a desktop, and the page's old address.
import { type Page, expect, test } from "./base-test";

const PANEL_3 = ["panel 3 of 4", "/images/den/den-007-p3.webp"];
const PANEL_4 = ["panel 4 of 4", "/images/den/den-007-p4.webp"];
const FULL_STRIP = ["full strip", "/images/den/den-007.webp"];
const STRIP_LINK = "https://tinyurl.com/igor-blog/?path=the-den%23strip-7";

async function openDen(page: Page) {
  // Bootstrap lays the page out; the videos and everything else from other sites stay away.
  await page.route(/^https:\/\/(?!cdn\.jsdelivr\.net\/npm\/bootstrap|code\.jquery)/, (route) => route.abort());
  await page.goto("/the-den", { waitUntil: "domcontentloaded" });
  // The headings grow when they get their share icons, which would move a panel away under the finger.
  await page.getByTitle("Share this section").first().waitFor({ state: "attached" });
  const viewer = page.locator("#den-lightbox");
  const picture = viewer.locator("img[data-den-current]");
  return {
    viewer,
    picture,
    panel4: page.locator('#strip-7 [data-den-panel="4"]'),
    shows: async ([counter, src]: string[]) => {
      await expect(viewer.locator(".den-lightbox__counter")).toHaveText(counter);
      await expect(picture).toHaveAttribute("src", src);
      // The next picture has its address before it has loaded, and only then takes the old one's place.
      await expect(picture).toHaveClass(/\bis-current\b/);
    },
    /** A point on the picture: how far across it, halfway down. */
    pointOn: async () => {
      const box = (await picture.boundingBox()) as { x: number; y: number; width: number; height: number };
      return (across: number) => ({ x: box.x + box.width * across, y: box.y + box.height / 2 });
    },
  };
}

test.describe("on an iPhone", () => {
  test.use({
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });

  test("a finger opens a panel, swipes and taps along the strip, and shares it", async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript(() => {
      navigator.canShare = () => true;
      navigator.share = async (data) => {
        const files = data?.files?.map((file) => [file.name, file.type]);
        document.body.dataset.shared = JSON.stringify({ ...data, files });
      };
    });
    const { viewer, picture, panel4, shows, pointOn } = await openDen(page);

    await test.step("a tap on panel 4 opens the viewer there, and the page behind is held still", async () => {
      await panel4.tap();
      await shows(PANEL_4);
      await expect(viewer).toHaveClass(/\bis-open\b/);
      for (const behind of ["html", "body"]) {
        await expect(page.locator(behind)).toHaveClass(/\bden-lightbox-open\b/);
        await expect(page.locator(behind)).toHaveCSS("overflow-y", "hidden");
      }
    });

    const at = await pointOn();
    const finger = await page.context().newCDPSession(page);
    const swipe = async (from: number, to: number) => {
      const touch = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: { x: number; y: number }[]) =>
        finger.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", [at(from)]);
      await touch("touchMove", [at((from + to) / 2)]);
      await touch("touchMove", [at(to)]);
      // Lifted at full speed, the finger leaves Chromium gliding for up to two seconds, and outside a Mac the next tap
      // only stops the glide: the Share button would get no click.
      await page.waitForTimeout(150);
      await touch("touchEnd", []);
    };

    await test.step("a swipe to the left goes on to the full strip, the last step; to the right goes back", async () => {
      await swipe(0.8, 0.2);
      await shows(FULL_STRIP);
      await expect(viewer.getByRole("button", { name: "Full strip" })).toHaveAttribute("aria-current", "true");
      await expect(viewer.locator("[aria-current]")).toHaveCount(1);
      await expect(viewer.locator(".den-lightbox__next")).toBeDisabled();
      await swipe(0.2, 0.8);
      await shows(PANEL_4);
      await swipe(0.2, 0.8);
      await shows(PANEL_3);
    });

    await test.step("Share hands over the strip's name, its link and its picture", async () => {
      // The picture is fetched when the viewer opens, to be ready for the tap.
      const fetched = () =>
        page.evaluate(
          (src) =>
            performance
              .getEntriesByName(new URL(src, location.href).href)
              .some((load) => (load as PerformanceResourceTiming).initiatorType === "fetch"),
          FULL_STRIP[1],
        );
      await expect.poll(fetched).toBe(true);
      const share = viewer.getByRole("button", { name: "Share this strip" });
      const size = await share.boundingBox();
      expect(size?.width).toBeGreaterThanOrEqual(44);
      expect(size?.height).toBeGreaterThanOrEqual(44);
      await share.tap();
      const shared = await page.waitForFunction(() => document.body.dataset.shared);
      expect(JSON.parse((await shared.jsonValue()) as string)).toEqual({
        title: "The Den #7 — Before AI / After AI",
        text: "The Den #7 — Before AI / After AI",
        url: STRIP_LINK,
        files: [["den-007.webp", "image/webp"]],
      });
      await expect(page.getByText("Link copied")).toHaveCount(0);
    });

    await test.step("a quick tap on the right third goes on; a press held there for 0.6 s does nothing", async () => {
      await page.clock.install();
      // Right after a swipe a tap does not count.
      await page.clock.fastForward(1000);
      await page.touchscreen.tap(at(0.85).x, at(0.85).y);
      await shows(PANEL_4);
      await page.mouse.move(at(0.85).x, at(0.85).y);
      await page.mouse.down();
      await page.clock.fastForward(600);
      await page.mouse.up();
      await shows(PANEL_4);
      await expect(viewer).toBeVisible();
    });

    await test.step("the arrow keys step, and stop at the full strip of the same comic", async () => {
      for (const [key, step] of [
        ["ArrowLeft", PANEL_3],
        ["ArrowRight", PANEL_4],
        ["ArrowRight", FULL_STRIP],
        ["ArrowRight", FULL_STRIP],
        ["ArrowLeft", PANEL_4],
      ] as const) {
        await page.keyboard.press(key);
        await shows(step);
      }
    });

    await test.step("every point of the picture is the picture, and its own menu is offered", async () => {
      const covered = await picture.evaluate((image) => {
        const box = image.getBoundingClientRect();
        const shares = [0.02, 0.17, 0.33, 0.5, 0.67, 0.83, 0.98];
        const hits = shares.flatMap((x) =>
          shares.map((y) => document.elementFromPoint(box.left + box.width * x, box.top + box.height * y)),
        );
        return hits.filter((hit) => hit !== image).map((hit) => hit?.className);
      });
      expect(covered).toEqual([]);
      await page.evaluate(() =>
        addEventListener("contextmenu", (menu) => {
          document.body.dataset.menu = menu.defaultPrevented ? "refused" : "offered";
        }),
      );
      await page.mouse.click(at(0.85).x, at(0.85).y, { button: "right" });
      await expect(page.locator("body")).toHaveAttribute("data-menu", "offered");
    });

    await test.step("Close lets the page behind move again", async () => {
      await viewer.getByRole("button", { name: "Close comic viewer" }).tap();
      await expect(viewer).toBeHidden();
      await expect(page.locator(".den-lightbox-open")).toHaveCount(0);
      await expect(page.locator("html")).not.toHaveCSS("overflow-y", "hidden");
    });
  });
});

test("on a desktop the keyboard stays inside the viewer, and Share copies the strip's link", async ({
  page,
  context,
  baseURL,
}) => {
  test.setTimeout(90_000);
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
  const { viewer, panel4, shows, pointOn } = await openDen(page);
  const close = viewer.getByRole("button", { name: "Close comic viewer" });

  await test.step("Close has the focus on opening, Shift+Tab goes round to the receipts, Tab back to Close", async () => {
    await panel4.click();
    await shows(PANEL_4);
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(viewer.getByRole("link", { name: "the receipts" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
  });

  await test.step("dragging the picture with the mouse steps too", async () => {
    const at = await pointOn();
    const drag = async (from: number, to: number) => {
      await page.mouse.move(at(from).x, at(from).y);
      await page.mouse.down();
      await page.mouse.move(at(to).x, at(to).y, { steps: 3 });
      await page.mouse.up();
    };
    await drag(0.8, 0.2);
    await shows(FULL_STRIP);
    await drag(0.2, 0.8);
    await shows(PANEL_4);
  });

  await test.step("Tab from the last dot reaches Share, and Enter copies the strip's link", async () => {
    await viewer.getByRole("button", { name: "Full strip" }).focus();
    await page.keyboard.press("Tab");
    await expect(viewer.getByRole("button", { name: "Share this strip" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Link copied")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(STRIP_LINK);
    await expect(viewer).toBeVisible();
    await expect(page.locator("#strip-7")).toHaveCount(1);
  });

  await test.step("Escape closes, and the focus is back on the panel that opened it", async () => {
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
    await expect(panel4).toBeFocused();
  });
});

test("the old address /den-viewer leads to /the-den", async ({ request }) => {
  const answer = await request.get("/den-viewer");
  expect(answer.status()).toBe(200);
  expect(await answer.text()).toMatch(/<meta http-equiv="refresh" content="0; url=[^"]*\/the-den">/);
});
