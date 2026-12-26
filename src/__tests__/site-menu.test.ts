import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const html = readFileSync(resolve(__dirname, "../../_includes/site-menu.html"), "utf8");
const menu = new DOMParser().parseFromString(html.replace(/\{\{.*?\}\}/g, "x"), "text/html");

describe("the header", () => {
  it("has a link home, which the keyboard can reach", () => {
    expect(menu.querySelector(".navbar-brand a")?.getAttribute("href")).toBe("/");
  });

  it("names every link and button, since they are only icons", () => {
    const unnamed = [...menu.querySelectorAll("nav a, nav button")].filter((el) => !el.getAttribute("aria-label"));
    expect(unnamed.map((el) => el.outerHTML)).toEqual([]);
  });
});
