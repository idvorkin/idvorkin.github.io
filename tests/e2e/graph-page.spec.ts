// ABOUTME: /graph#eulogy with the real force-graph library: the panel above the graph, and the buttons under it.
// ABOUTME: What each button does to the graph is in vitest; here a mouse can get at them.
import { expect, test } from "./base-test";

test("/graph#eulogy shows the eulogy in its panel, also after Center and Collapse", async ({ page }) => {
  test.setTimeout(90_000);
  await page.route(
    (url) => !["localhost", "code.jquery.com", "unpkg.com"].includes(url.hostname),
    (route) => route.abort(),
  );
  await page.goto("/graph#eulogy", { waitUntil: "domcontentloaded" });
  const panel = page.locator("#detail");
  const expectTheEulogy = async () => {
    await expect(panel.getByRole("link", { name: "Eulogy" })).toHaveAttribute("href", "/eulogy");
    await expect(panel).toContainText("Wearing a silly hat");
    await expect(panel).toBeVisible();
  };

  await test.step("the graph is drawn, and the panel has the eulogy's link and description", async () => {
    await expect(page.locator("#graph canvas")).toBeVisible();
    await expectTheEulogy();
  });

  for (const name of ["Center", "Collapse"]) {
    await test.step(`${name} can be clicked, and the panel is still there`, async () => {
      await page.getByRole("button", { name, exact: true }).click();
      await expectTheEulogy();
    });
  }
});
