# Words and buttons a change adds

Every word and button on the page asks for attention. This draws the comment bar
and the comment box at two commits, on made-up data, and counts both:

```bash
just screen-count <folder> [before] [after]
```

Before is the commit the branch started from and After its newest commit, unless
named. A phone is 390 by 844, a computer 1440 by 900. It needs no blog build:
only `assets/js/annotate.js` comes from the two commits; the page around it and
its data are the ones here, the same for both. No request leaves the computer.

It prints one line per screen, such as `Comment bar: −2 buttons on a phone; −10
words, −4 buttons on a computer`, then the pieces added and removed. The folder
gets:

- the Before and After pictures, safe to publish;
- `count.json`, every count with its pieces;
- `views.json`, the changed screens as a change story's `views`, captioned with
  the printed line. Look at the pictures, then add `inspected` to each and
  `faults` to each After picture.

The count is a hint. Whatever fails is said in one line and the command still
exits 0.

## What counts

- **A word** has a letter or digit and can be seen, the hint in an empty text box
  included. Hidden, see-through, cut-off and screen-reader-only text does not
  count. Text further down a scrolling page does. Words inside pictures do not.
- **A button** is anything to press: a button, link, checkbox or menu. One inside
  another counts once.
- **A swap** that leaves the total alone is said as such. A number that ticked is
  not a change.
- Words moved behind a tap count as removed.

## Files

- `count_in_page.js`: the counter, run in the page. It knows nothing of the blog.
- `compare.mjs`: the difference, the caption and the `views` entries.
- `blog.mjs`: the blog's two screens and the command. A new screen is a row in
  `SCREENS`.

The tests are `src/__tests__/screen-count.test.ts` and
`tests/e2e/screen-count.spec.ts`. Change a rule and its row in the second one.
