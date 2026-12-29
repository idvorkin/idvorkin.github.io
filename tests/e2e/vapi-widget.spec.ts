// ABOUTME: Tony's chat widget on /tesla: its script and its settings, as the page's HTML has them.
// ABOUTME: Vapi's script itself is dropped: it would start a chat client, and prove nothing of the page.
import { expect, test } from "./base-test";

test("/tesla has Tony's chat widget, with his settings, under its heading", async ({ page }) => {
  await page.route(
    (url) => url.hostname !== "localhost",
    (route) => route.abort(),
  );
  await page.goto("/tesla", { waitUntil: "domcontentloaded" });

  const found = await page.evaluate(() => ({
    scripts: [...document.scripts].map((script) => script.src).filter((src) => src.includes("vapi")),
    widgets: [...document.querySelectorAll("vapi-widget")].map((widget) =>
      Object.fromEntries([...widget.attributes].map(({ name, value }) => [name, value])),
    ),
    outline: [...document.querySelectorAll("h1, h2, h3, vapi-widget")]
      .map((element) => (element.matches("vapi-widget") ? "the widget" : element.textContent?.trim()))
      .join(" > "),
  }));
  expect(found).toEqual({
    scripts: [expect.stringContaining("@vapi-ai/client-sdk-react")],
    widgets: [
      {
        "public-key": "49b277de-d508-4062-bec2-503e40915be4",
        "assistant-id": "f5fe3b31-0ff6-4395-bc08-bc8ebbbf48a6",
        mode: "chat",
        theme: "dark",
        "main-label": "Talk to Tony",
        "base-color": "#2c2c2c",
        "accent-color": "#c0392b",
      },
    ],
    outline: expect.stringMatching(/ > Talk to Tony[^>]* > the widget/),
  });
});
