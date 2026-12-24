// ABOUTME: Terminal recordings play on the pages that have them, and only those pages load the player.
import { expect, test } from "./base-test";

const CAST = `{"version": 2, "width": 40, "height": 5}
[0.1, "o", "hello from the recording"]
[60.0, "o", "bye"]
`;

for (const [path, count] of [
  ["/gpt", 2],
  ["/asciinema", 1],
] as const) {
  test(`${path}: a recording plays`, async ({ page }) => {
    await page.route("https://raw.githubusercontent.com/idvorkin/blob/master/**/*.cast", (route) =>
      route.fulfill({ body: CAST, headers: { "access-control-allow-origin": "*" } }),
    );
    await page.goto(path);
    const players = page.locator("asciinema-player");
    await expect(players).toHaveCount(count);
    await expect(players.locator(".ap-player")).toHaveCount(count);
    const first = players.first();
    await first.scrollIntoViewIfNeeded();
    await first.locator(".ap-overlay-start").click();
    await expect(first).toContainText("hello from the recording");
  });
}

test("a page without a recording does not load the player", async ({ page }) => {
  await page.goto("/agency");
  await expect(page.locator('script[src*="asciinema"]')).toHaveCount(0);
});
