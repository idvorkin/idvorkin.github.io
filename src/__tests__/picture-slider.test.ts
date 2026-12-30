// ABOUTME: Checks the slider that switches between the felt characters and the drawing on /jev.
// ABOUTME: Runs on the page's real include, so a change to its markup is tested too.
// Intent: the author asked for "a slider to pick between pictures", with the felt characters first.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { setupPictureSlider } from "../picture-slider";

const include = readFileSync(resolve(__dirname, "../../_includes/jev-combine.html"), "utf8");

const shown = () =>
  Array.from(document.querySelectorAll<HTMLElement>("[data-picture]"))
    .filter((el) => !el.hidden && !el.classList.contains("is-off"))
    .map((el) => el.dataset.picture);

describe("the picture slider on /jev", () => {
  let slider: HTMLInputElement;

  beforeEach(() => {
    const page = new DOMParser().parseFromString(include, "text/html");
    document.body.replaceChildren(page.querySelector("[data-picture-slider]") as HTMLElement);
    slider = document.querySelector("input") as HTMLInputElement;
  });

  it("shows only the felt characters before any script runs", () => {
    expect(shown()).toEqual(["Felt characters"]);
  });

  it("switches to the drawing and back, and says which one shows", () => {
    setupPictureSlider(document.querySelector("[data-picture-slider]") as HTMLElement);
    expect(shown()).toEqual(["Felt characters"]);

    slider.value = "1";
    slider.dispatchEvent(new Event("input"));
    expect(shown()).toEqual(["Drawing"]);
    expect(slider.getAttribute("aria-valuetext")).toBe("Drawing");

    slider.value = "0";
    slider.dispatchEvent(new Event("input"));
    expect(shown()).toEqual(["Felt characters"]);
    expect(slider.getAttribute("aria-valuetext")).toBe("Felt characters");
  });

  it("switches when the name at either end is pressed", () => {
    setupPictureSlider(document.querySelector("[data-picture-slider]") as HTMLElement);
    const [felt, drawing] = Array.from(document.querySelectorAll<HTMLElement>("[data-end]"));
    drawing.click();
    expect([shown(), slider.value]).toEqual([["Drawing"], "1"]);
    felt.click();
    expect([shown(), slider.value]).toEqual([["Felt characters"], "0"]);
  });
});
