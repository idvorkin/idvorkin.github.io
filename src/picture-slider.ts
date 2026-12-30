// ABOUTME: Switches between several versions of one picture with a small slider.
// ABOUTME: Finds each [data-picture-slider] block, reveals its slider, and shows the version it points at.

export function setupPictureSlider(root: HTMLElement): void {
  const slider = root.querySelector<HTMLInputElement>("input[type=range]");
  const pictures = Array.from(root.querySelectorAll<HTMLElement>("[data-picture]"));
  if (!slider || pictures.length < 2) return;
  const ends = Array.from(root.querySelectorAll<HTMLElement>("[data-end]"));

  const show = () => {
    const chosen = Number(slider.value);
    pictures.forEach((picture, i) => {
      picture.classList.toggle("is-off", i !== chosen);
    });
    for (const end of ends) end.classList.toggle("is-shown", Number(end.dataset.end) === chosen);
    slider.setAttribute("aria-valuetext", pictures[chosen].dataset.picture ?? "");
  };

  slider.addEventListener("input", show);
  for (const end of ends) {
    end.addEventListener("click", () => {
      slider.value = end.dataset.end ?? "0";
      show();
    });
  }
  // Bootstrap forces display: none on [hidden], which would let the block's height jump between
  // versions. From here on the class hides a version and keeps its room.
  for (const picture of pictures) picture.hidden = false;
  root.classList.add("is-live");
  show();
}

for (const root of Array.from(document.querySelectorAll<HTMLElement>("[data-picture-slider]"))) {
  setupPictureSlider(root);
}
