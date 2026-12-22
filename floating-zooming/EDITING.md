# Editing Floating and Zooming

The explainer is one static page, `floating-zooming/app.html` (front matter `layout: empty`, permalink `/floating-zooming/app.html`), plus felt sprites in `floating-zooming/art/`. It needs no build step of its own.

Readers see it inside the post `_d/staying-afloat.md` (https://idvork.in/staying-afloat), which iframes `?embed=float`: Part 1's scene and panel only. Prose edits go in the post. `/floating-zooming/`, `/floating` and `/zooming` redirect to the post. Part 2, Zooming, still works in `app.html` and at `?embed=zoom`, but nothing embeds it and the post leaves it out on purpose.

`app.html` is in `.prettierignore`, so the hook can't reformat it.

## Layout

**The default view is the picture, the two strips and the stress tolerance row.** The how-to is a caption under the scene, not an overlay. Everything else (presets, dials, the balloon and weight chips, Add your own, Sound) is in the `#more` disclosure, "More controls", closed in the embed and open standalone. Closed, the scene is centered and fills one screen. Open, the controls sit beside the scene from a 660px column (`.side`); in a narrower one they go under it, and the scene follows the reader down them (`follow()`, capped at half the screen so controls stay visible).

**The embed is touch-first.** Its rules are under `/* ---- embed mode` in the stylesheet.

- The iframe never scrolls by itself, because a nested scroller traps a finger's swipe. The embed posts `{afloat: 'height', h}` and the post's inline script sizes the iframe to fit.
- The post calls `iframe.contentWindow.afloatView(top, vh)` straight from its scroll handler (same origin). Don't make that a `postMessage`: a message lands a frame late and the scene shudders on every scroll.
- `fitScene()` sizes the scene from that viewport height: as wide as the column, no taller than one screen less the strips, capped at 680px. Under 500px wide it sets `.narrow` on the figure (480-wide framing, bigger labels).
- Size things in `fitScene()`, never by `100vh` or a viewport media query. Inside a fit-to-content iframe `100vh` is the whole iframe, and an iPad's scene beside its controls is phone-sized.
- Under `(pointer: coarse)` every control is at least 44px.

## Ground rules from Igor (keep these)

- **Two separate ideas, never blended.** Part 1 _Floating_ is about coping capacity: balloons, weights, water. Part 2 _Zooming_ is about how pain narrows attention, and how to widen it again. They're linked as a series and nothing more.
- **Weights are named things, not "not X".** For example "anger" and "debt", not "people not liking me". Balloons and weights are separate: cutting a weight doesn't add a balloon.
- **Sleep matters most.** Its dial has `power: 2.5` and the sprite grows (`grow`).
- **Dials:** Sleep, Friends, Family time (how much time you spend with them), Moving. Each dial is a weight at one end and a balloon at the other.
- **Stress tolerance** is the only thing that moves the water: `WATER = waterOf(100 - t)`, so higher tolerance puts the water lower and the same load sinks you later. It's one horizontal slider, always in view, between the caption and More controls. Keep it horizontal: a vertical range needs `touch-action: none` and traps a swipe. Don't add a "where panic sets in" control; Igor rejected it.
- **Felt raccoon art only.** No vector people. His shirt reads "THIS TOO SHALL PASS".
- **Game feel matters**, and sound is off by default. Removing a balloon pops it, removing a weight lets it go into the sea, and scissors cut strings or chains.
- **Nothing covers the scene.** The waterline and the water are the point of the picture, so spare items live in felt strips that frame the scene, never in an overlay. The strips are one row and a fixed height, so adding a tag never moves the scene; a long row scrolls sideways.
- **Good things on top, weights below.** The top strip holds the tools (scissors, balloon pump) and the spare balloons; the bottom strip, under the water, holds the spare weights. A dial is one thing that's either a balloon or a weight, so its tag waits in the strip it isn't in the scene from: with the sleep balloon up, "bad sleep" is in the bottom strip, and tapping it there takes the balloon away and hangs the weight. Off altogether, it's in both strips. Dropping anything into either strip takes it off.
- **The raccoon never leaves the frame**. `frame()` clamps the camera to him after easing it, and that wins over keeping the water or the balloon tops in view. Don't put a CSS transition on `#floater`: its transform is rewritten every frame, so a transition makes him trail his own position and drift out of the frame.
- **The pump is a tool, not a gesture.** Tap it to arm it (it glows), then tap or hold balloons to pump them; tap it again or press Escape to put it down. Dragging the pump onto a balloon pumps that one once. Holding a balloon still pumps it too.

## Where things live in `app.html`

| What                                                                | Search for                                                                |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Sprite config (figure, balloons, weights, chain, ring, water)       | `var ART = {` and `var FIGURES = {`                                       |
| Raccoon anchors (paws, feet, head, face points for expressions)     | `FIGURES.A2` (sprite pixels; the code converts to scene units)            |
| Items: dials and toggles (labels, sizes, colors, power)             | `var DIALS = [` / `var TOGGLES = [`                                       |
| Height math (lift − load → feet height, sink depth)                 | `var net = lift - load;` and `var shown =`                                |
| Zones (thriving / coping / barely coping / overwhelmed)             | `function zoneOf` and `buildZones`                                        |
| Camera (keeps water in frame, zooms out up to 1.4× before cropping) | `// the water (and the overwhelmed tag) is always in frame`               |
| Raccoon alive: breathing, trembling, sweat, face mood               | `function alive(` and the `#face` CSS                                     |
| Overwhelmed gasp cycle                                              | `// overwhelmed: he doesn't just sit under`                               |
| Weight pendulum swing                                               | `// a pendulum on its drop`                                               |
| Controls: hold to pump, drag to flip, strips, scissors, pump        | `// ---------- inline controls`, `renderTray`, `$('scissors')`, `pumpBtn` |
| Pop and let go                                                      | `function popBalloon`, `n.fall`, `n.fly`                                  |
| Layout: sticky scene + side panel (≥1024px), sticky scene on phone  | `/* ---- inline controls: sticky scene + side panel`                      |
| Embed layout: scene size, More controls, following the scroll       | `function fitScene`, `function follow`, `window.afloatView`               |

## Pending

- **Felt scared-face sprite.** Until there is one, a hand-drawn felt overlay (`#face`) shows the moods. The code is ready: add `scared: 'art/floating-A2-scared.webp'` to `FIGURES.A2` and it swaps in when he's overwhelmed. Make the sprite with the `gen-image` skill as an image edit of `art/floating-A2.webp`: face only, same pose and framing, 677×1024, feet at about (316,1010), raised paw at about (565,205).

## How to check a change

1. Run `just serve` and open `/staying-afloat` (embedded) or `/floating-zooming/app.html` (standalone), or open `floating-zooming/app.html` directly (file:// works, but skip the front-matter lines), or review with Lavish: `lavish-axi app.html`, then `lavish-axi poll app.html --agent-reply "..."` after every change so the board never goes deaf.
2. Playwright smoke test: load the page, scroll to `#float-wrap`, and check there are no `pageerror`s and no horizontal overflow at 1440×900 and 390×844. Useful selectors: `#zone-val` (current zone, hidden but kept updated), `#dial-sleep` … `#dial-moving`, `#tolerance`, `#preset-both` / `#preset-neither` / `#preset-reset`, toggle buttons by accessible name (for example `^pain,`), `#tray-up .spare` (balloons), `#tray .spare` (weights), `#scissors`, `#pump`, `#more > summary` (open it before touching anything in the panel), `#face[data-mood]`.
3. Screenshot `#float-figure` in these states: default, everything on (`#preset-both`), every weight on with sleep at −3 (overwhelmed: he should gasp up and sink), and low tolerance.

4. **For a layout change,** also run Playwright with touch emulation at 390x844, 844x390, 820x1180 and 1180x820: tap a tag in each strip, hold to pump, drag to flip, scissors, open More controls, drag a slider. A swipe on the scene and on the panel must scroll the page. Drive fingers with CDP `Input.dispatchTouchEvent` (headless ignores `Input.synthesizeScrollGesture`), and hide `#dev-info-banner`, which covers the top of the scene on the local server. Screenshots stall frames, so don't count them as jank.

Respect `prefers-reduced-motion`. Every animation has a reduced-motion path, so keep it that way.
