# The Den: panel geometry contract

What a strip has to hit and what the viewer may assume. Nothing here is about
style.

## Canvas and grid

- **1600 x 1600 px**, square, opaque, webp quality 90.
- Cream **#F7F0D4** behind and between the panels, and in any letterbox bars.
- Four panels, 2 x 2: p1 top-left, p2 top-right, p3 bottom-left, p4 bottom-right.
- Outer margin **32**, gutter **32**, panel **752**, border stroke **8**:
  32 + 752 + 32 + 752 + 32 = 1600.

| panel | x   | y   | w   | h   |
| ----- | --- | --- | --- | --- |
| p1    | 32  | 32  | 752 | 752 |
| p2    | 816 | 32  | 752 | 752 |
| p3    | 32  | 816 | 752 | 752 |
| p4    | 816 | 816 | 752 | 752 |

A panel's rect is the **outer edge of its black border**. The stroke is drawn
inside the rect, so cropping the rect keeps the frame line.

**Tolerance: 8 px per edge.** `gutter/check-geometry.py <strip>` measures margins,
gutters and panels, and exits 0 within tolerance. Outside it, regenerate or
hard-crop to the contract before publishing.

Some strips up to #8 are off the contract, so measure one of those before
assuming its grid. They still work in the viewer, which shows the pre-cut panel
files.

## Border

**8 px** black, the same on all four sides of every panel, 6-10 accepted. Square
corners.

## Bubble safe area

Every speech balloon, outline and tail included, sits **fully inside the panel
rect inset by 24 px on all sides**: a 704 x 704 live area (p1: x 56..759,
y 56..759; add 784 to x or y for the other panels). No balloon touches or crosses
a panel border or the canvas edge. Tails point inward.

## Lettering

- All-caps **cap-height at least 28 px** on the 1600 canvas. A panel on a phone is
  shown at about half that scale, so 28 px reads as 14 px, the floor for
  legibility.
- Mixed-case lettering: **x-height at least 20 px**, cap-height still at least 28.
- At the floor, about **28 characters per line and at most 3 lines** fit a
  balloon.
- The floor also covers lettering on props that the story needs: clipboards,
  monitors, book pages. Decorative background text is exempt but must not read as
  a caption.

## Per-panel exports

Every strip also ships `images/den/den-0NN-p1.webp` to `-p4.webp`, **800 x 800
px** each, webp quality 90, cropped at the panel's border.
`gutter/cut-panels.py <strip>` makes them and `gutter/check-panels.py <strip>`
checks them; the commands are in `recipe.md` → Export and register.
`check-panels` is the gate that matters at publish.

The viewer on `/the-den` shows the panel files for steps 1-4 and the full strip
last.

## Paste into the generation prompt

Only for a whole page drawn in one GPT call. A per-panel call asks for one square
panel instead (the Layout block under Prompt in `recipe.md`), and the `magick`
composite applies this geometry.

> LAYOUT: a four-panel comic strip, square 1600x1600, a strict 2x2 grid on a
> warm cream page. A 32 px cream margin runs around the whole page and a 32 px
> cream gutter separates the panels both horizontally and vertically, so each of
> the four panels is an equal 752 x 752 square. Each panel has a uniform 8 px
> square-cornered black border. Keep every speech balloon, including its tail,
> at least 24 px clear of its panel border — no balloon may touch, cross or be
> clipped by a panel edge. Hand-letter all dialogue in all-caps at a generous
> size: capital letters must be at least 28 px tall, about a twenty-sixth of a
> panel's width, and no balloon carries more than three lines of about 28
> characters.
