// ABOUTME: Compares two counts of one screen and words the result as a pull request's caption.
// ABOUTME: Also shapes the pictures into the entries a change story's `views` field takes.

// Digits are blanked, so a clock or a counter that ticked between two pictures is not a changed piece.
const key = (piece) => piece.replace(/\d+/g, "#");
const wordsOf = (texts) => texts.flatMap((text) => text.split(" ")).filter((word) => /[\p{L}\p{N}]/u.test(word));

function without(pieces, others) {
  const left = new Map();
  for (const other of others) left.set(key(other), (left.get(key(other)) || 0) + 1);
  return pieces.filter((piece) => {
    const same = left.get(key(piece)) || 0;
    if (same) left.set(key(piece), same - 1);
    return !same;
  });
}

export function compare(before, after) {
  return {
    words: after.words - before.words,
    buttons: after.buttons - before.buttons,
    wordsSwapped: without(wordsOf(after.texts), wordsOf(before.texts)).length > 0,
    buttonsSwapped: without(after.names, before.names).length > 0,
    addedTexts: without(after.texts, before.texts),
    removedTexts: without(before.texts, after.texts),
    addedButtons: without(after.names, before.names),
    removedButtons: without(before.names, after.names),
  };
}

const amount = (n, noun) => `${n > 0 ? "+" : "−"}${Math.abs(n)} ${noun}${Math.abs(n) === 1 ? "" : "s"}`;

export function describe(change) {
  const parts = [];
  if (change.words) parts.push(amount(change.words, "word"));
  else if (change.wordsSwapped) parts.push("words swapped, same total");
  if (change.buttons) parts.push(amount(change.buttons, "button"));
  // A button given another label already shows as a swapped word.
  else if (change.buttonsSwapped && !parts.length) parts.push("buttons swapped, same total");
  return parts.join(", ") || "no change in words or buttons";
}

export function caption(screen, phone, computer) {
  const [onPhone, onComputer] = [describe(phone), describe(computer)];
  if (onPhone === onComputer) return `${screen}: ${onPhone}`;
  return `${screen}: ${onPhone} on a phone; ${onComputer} on a computer`;
}

export const slug = (screen) => screen.toLowerCase().replace(/\W+/g, "-");

// `pictures` and `versions` hold one entry per side: { before, after }.
export function storyView(screen, captionLine, pictures, versions) {
  const side = (name) =>
    pictures[name].map(({ path, size }) => ({
      path,
      alt: `${screen} on a ${size}, ${name}, made-up data`,
      captureHead: versions[name],
    }));
  return { id: slug(screen), caption: captionLine, kind: "changed", before: side("before"), after: side("after") };
}
