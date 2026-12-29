// ABOUTME: The body map on /physical-pain: four tappable spots on the raccoon, each a link to its section.
// ABOUTME: One visit: what the figure is, then every spot by mouse on a wide window, by keyboard, and on a phone's width.
import { expect, test } from "./base-test";

test("every spot on the raccoon leads to its section, by mouse and by keyboard, wide and narrow", async ({ page }) => {
  test.setTimeout(90_000);
  // Bootstrap lays the page out, jQuery fills in the contents and the headings' share icons.
  await page.route(/^https:\/\/(?!cdn\.jsdelivr\.net\/npm\/bootstrap|code\.jquery)/, (route) => route.abort());
  // Jumps to a section without the slide on the way.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/physical-pain", { waitUntil: "domcontentloaded" });

  const map = page.locator("#pain-body-map");
  const spot = (region: string) => map.locator(`a[data-region="${region}"]`);
  const landsOn = async (section: string) => {
    await expect(page).toHaveURL(new RegExp(`/physical-pain${section}$`));
    const fromTop = () => page.locator(section).evaluate((heading) => Math.abs(heading.getBoundingClientRect().top));
    await expect.poll(fromTop, `${section} is at the top`).toBeLessThan(40);
  };
  const backToTheMap = () =>
    page.evaluate(() => {
      history.replaceState(null, "", location.pathname);
      document.getElementById("pain-body-map")?.scrollIntoView({ block: "center" });
    });

  await test.step("four links, each named, each to a section that is on the page once", async () => {
    const links = await map.locator("a").evaluateAll((all) =>
      all.map((link) => ({
        region: link.getAttribute("data-region"),
        label: link.querySelector("text")?.textContent?.trim(),
        name: link.getAttribute("aria-label"),
        section: link.getAttribute("href"),
        sections: document.querySelectorAll(`[id="${link.getAttribute("href")?.slice(1)}"]`).length,
      })),
    );
    expect(links).toEqual([
      {
        region: "shoulders",
        label: "Shoulders",
        name: "Shoulders: jump to Shoulder Pain",
        section: "#shoulder-pain",
        sections: 1,
      },
      { region: "back", label: "Back", name: "Back: jump to Back Pain", section: "#back-pain", sections: 1 },
      {
        region: "hips",
        label: "Hips & glutes",
        name: "Hips and glutes: jump to Rotation for stiffness",
        section: "#rotation-for-stiffness",
        sections: 1,
      },
      { region: "knees", label: "Knees", name: "Knees: jump to Knee Pain", section: "#knee-pain", sections: 1 },
    ]);
  });

  await test.step("the picture is the raccoon's, the server has it, and a screen reader hears what it is", async () => {
    await expect(map.getByRole("img", { name: /raccoon/ })).toBeVisible();
    const answers = () =>
      map.locator("image").evaluate((image) => {
        const src = image.getAttribute("href") ?? "";
        const loads = performance.getEntriesByName(new URL(src, location.href).href);
        return { src, status: loads.map((load) => (load as any).responseStatus) };
      });
    await expect.poll(answers).toEqual({ src: "/images/raccoon-physical-pain-back.webp", status: [200] });
  });

  await test.step("it stands between the contents list and the first section, and is not in the contents", async () => {
    const order = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '#content-holder > ul:has(a[href="#places-ive-had-pain"]), #pain-body-map, #places-ive-had-pain',
        ),
      ].map((el) => el.id || "contents"),
    );
    expect(order).toEqual(["contents", "pain-body-map", "places-ive-had-pain"]);
    await expect(map.locator("h1, h2, h3, h4, h5, h6, [role=heading]")).toHaveCount(0);
    await expect(page.locator("#ui-toc-affix")).toContainText("Shoulder Pain");
    await expect(page.locator("#ui-toc-affix")).not.toContainText("Where does it hurt?");
  });

  await test.step("Tab stops at each spot with a visible ring, and Enter goes to its section", async () => {
    // The contents list's last link is what the reader tabs from.
    await page.locator('#content-holder > ul a[href="#great-books-for-across-the-board-improvements"]').focus();
    for (const region of ["shoulders", "back", "hips", "knees"]) {
      const edge = spot(region).locator(".pm-zone").first();
      await expect(edge, region).toHaveCSS("stroke-width", "4px");
      await page.keyboard.press("Tab");
      await expect(spot(region)).toBeFocused();
      await expect(edge, region).toHaveCSS("stroke-width", "7px");
    }
    await page.keyboard.press("Enter");
    await landsOn("#knee-pain");
  });

  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await test.step(`at ${width} px a click on each label, or on a knee, goes to its section`, async () => {
      await page.setViewportSize({ width, height });
      for (const [region, target, section] of [
        ["shoulders", "text", "#shoulder-pain"],
        ["back", "text", "#back-pain"],
        ["hips", "text", "#rotation-for-stiffness"],
        ["knees", "text", "#knee-pain"],
        ["knees", "circle >> nth=0", "#knee-pain"],
        ["knees", "circle >> nth=1", "#knee-pain"],
      ]) {
        await backToTheMap();
        await spot(region).locator(target).click();
        await landsOn(section);
      }
    });
  }
});
