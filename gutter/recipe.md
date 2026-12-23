# How the pictures are made

Gutter's recipe, in the order the work happens. `characters.md` says what each
character looks like, `contract.md` holds the page geometry, `SEAT.md` says how
a job runs. Run every command from the repo root.

| Picture                                                                        | Model                                                                  | Price           |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | --------------- |
| Strip panel                                                                    | Muse Image 2 (`--model muse2`); fallback Muse Image 1 (`--model muse`) | \$0.01          |
| Cutout                                                                         | Muse Image 1, the script's default                                     | \$0.01          |
| Set reference panel, new character's first design, or a whole page in one call | GPT Image (`--model gpt`)                                              | \$0.15          |
| Video of a finished strip                                                      | Muse Video 2; Gemini Omni panel by panel                               | see Video below |

Don't use Gemini for stills. Muse 2 poses cutouts stiffly and tints metal
magenta, so cutouts stay on Muse 1.

## Decide what to draw

A strip is four square panels, 2x2, in the plush-3D house style. Before the
first call:

1. **List about eight ways to show each panel that carries the joke.** Score
   each: is it funny, does it read with no words at 190 px wide (a panel's size
   when the whole strip is on a phone), and can the model draw it? One rigid
   object in one hand is easy; slack, stretched or two-handed objects are not.
   Check contrast at that size too.
2. **Swap a prop that keeps coming out badly** for one that is easier to draw
   and says the idea better. Don't keep rewording the prompt.
3. **Put the first speaker on the left.** Otherwise the reader reads the reply
   first.
4. **Reread the script for anything a model draws wrong:** an object asked to be
   odd ("backwards", "upside down"), two props in one spot (glasses plus an
   eyepiece), a line that contradicts a reference. State an odd pose as
   geometry: "the wide end pressed to his eye, the narrow end pointing at the
   coins". Never name another object to get a shape, because the model draws
   the object you named. Or rework the gag. Reread inherited prompt text in full
   too.

## References

The API is stateless and can't tell one attached image from another, so attach
them in this order and name each by position ("Reference 1 is…"). Don't use
Meta's `@Image1` tags: through OpenRouter they pick the wrong character.

1. **The style authority**, always first: `images/raccoon-nerd.webp`. "When
   anything disagrees with reference 1 about style, reference 1 wins."
2. **Character sheets**, only for who is in this panel. "That plush raccoon IS
   Larry. Reproduce him exactly; only his pose changes."
   - Larry: `images/larry-anchor-sheet.webp`, `images/raccoon-larry.webp`,
     `images/larry-claw-ref.png` (a close-up of the claw joined to the sleeve).
   - Igor: `images/igor-anchor-sheet.webp`, the one ref with TECHNOLOGIST fully
     legible.
   - Gutter: `images/raccoon-gutter.webp`. Rex: `images/raccoon-rex.webp`.
3. **New props and places**, each drawn alone first (below).
4. **A finished panel, last.** Once one panel of this strip is right, attach it
   to all the others: "a FINISHED PANEL of this same strip. Match it exactly for
   color, light, fur, faces, the room and the lettering. Do NOT copy its pose,
   framing, props or balloon words." It also keeps Larry's beard long and
   silver. Until then, use the set's GPT reference panel.

Leave out sheets for characters who aren't in the panel, old strips, and the
armchair shot: they pull the picture off-model. The blue robots have no
sheet, so use their wording in `characters.md`. Never montage references into one
image; the model needs them separate and named.

**Draw anything new alone first.** A prop, a one-strip character or a recurring
place gets its own Muse call: one thing on a plain warm-grey backdrop (or the
empty room), house style, nothing else in frame. Defects and lettering are much
easier to fix there than in four busy panels. Keep character sheets
empty-pawed: a sheet holding a weapon trips the content filter on every panel it
is attached to.

**Set reference panels.** For a place that recurs across strips, render one
finished panel with GPT once and reuse it. An empty-room Muse plate is the cheap
stand-in when a set has no panel. The attic's panel is not in the repo; on the
dev VM it is
`~/tmp/agent/skill/gutter/2026-09-26-muse-replicate/refs/gpt-p3.png`. Its Igor
wears a towel, so with it attached add "his neck and shoulders are bare and his
whole green t-shirt is visible" to any panel with Igor.

## Prompt

One prompt file per panel. Order matters: the style block has to land before
the model has committed to a look. `comic-panels.md`, in
`~/gits/chop-conventions/skills/gen-image/`, has longer wording for most blocks.

1. **Layout.** "ONE single square comic panel, 1:1. It is one panel from a
   four-panel strip; draw only this one panel."
2. **Render style, flagged as the most important instruction.** Copy the
   needle-felted plush block from `comic-panels.md` verbatim, and add what it is
   not: flat 2D, line art, cel-shaded, vector, a white studio background.
3. **The references**, one sentence each, in the order attached.
4. **The set**, as a named block (below), in warm words. Muse paints "grey-white
   brick" or "clean daylight" cold, whatever the style block says. Write "warm
   cream-painted brick", "warm golden late-afternoon sun", "honey-brown
   wood-paneled walls".
5. **Recurring props.** Any phone is "a modern smartphone, never a flip phone,
   never a keypad feature phone".
6. **Characters.** The canon and anti-canon from `characters.md`, plus:
   - Igor's eyes are always big, round and wide open. Show suspicion with a paw
     on the chin; "squinting" gives a scowl. Quote his shirt word exactly.
   - Larry's claw, as a pair with the paw: "ONE OF LARRY'S ARMS ALWAYS ENDS IN
     ONE GIANT GLOSSY RED LOBSTER CLAW, joined to his sleeve at the wrist, raised
     at shoulder height with its pincers UP, CLEARLY VISIBLE, touching nothing.
     His other hand is an ORDINARY furry brown raccoon paw. Exactly ONE red claw
     and exactly ONE furry paw. Never two claws, never zero. One soft plush claw,
     no lobster legs."
   - Larry's feet: "plain brown leather lace-up shoes".
7. **Lettering.** "Use exactly these words and no other text anywhere in the
   image." Quote every balloon, and name its full stop or it gets dropped: "reads
   exactly 'REX.' with the full stop". Balloons go along the top; "nothing is
   lettered in the bottom half". Characters speak in white balloons. A phone or AI voice speaks
   in warm cream with a jagged border in every panel, because the color is the
   speaker tag. Muse 2 letters small, so ask for big balloons and lettering.
8. **This panel:** who stands where, each balloon's words, where its tail ends.
9. **Camera**, with "every character stays FULLY IN FRAME with head and face
   never cropped" on any angle. Name a different camera in at least one panel,
   since matching to a finished panel tends to copy its framing.
10. **A short checklist** of this panel's must-haves, then a one-line **FINAL
    STYLE REMINDER**.

**A bare negative deletes the thing.** "Never two claws" alone gives no claws.
Say what is always there first, then what is never there. For clothes, name the
replacement: "lace-up shoes" works, "no Crocs" doesn't.

Between variants of a panel, change only the camera and balloon placement. Keep
the character, lettering and style text identical, so the pick is about staging.

### A fixed set, named once

Describe a recurring place once, give it a name, and paste the same block into
every panel that uses it. THE GYM, modeled on Flow Fitness in Fremont:

> THE GYM — ONE FIXED SET, IDENTICAL IN EVERY PANEL THAT USES IT: a bright, airy
> neighborhood kettlebell studio. Black rubber-tile floor. Along the left-hand
> wall, a long low steel rack holding a neat row of cast-iron kettlebells graded
> small to large. Tall industrial windows fill the right-hand wall with warm
> golden late-afternoon sun and a glimpse of green trees outside. One black flat
> weight bench stands in the open middle of the floor. Warm cream-painted brick
> walls, exposed white ceiling ductwork, a wall clock, a couple of chalk-dusted
> lifting platforms. There are NO treadmills, NO ellipticals, NO wall of cardio
> machines, NO weight-machine towers, NO mirrors-and-neon commercial-gym look.
> It is bright and sunlit, never dim or blue-lit. It is always unmistakably the
> SAME room, same kettlebell rack, same windows, same bench, same floor, same
> light, viewed from a similar direction.

## Generate and edit

One call per panel, never the whole page. Run panels and variants in parallel.

```bash
GEN=~/gits/chop-conventions/skills/gen-image/openrouter-image.py
$GEN @panel-3.txt panel-3.png --model muse2 --aspect 1:1 \
  --ref images/raccoon-nerd.webp \
  --ref images/larry-anchor-sheet.webp \
  --ref images/raccoon-larry.webp \
  --ref images/larry-claw-ref.png \
  --ref <a finished panel, or the set's GPT panel>
```

- `muse2` needs an up-to-date chop-conventions checkout. An older script sends
  the word through as the model id and the call fails.
- The script sends Muse 2 `1600x1600` and GPT `2048x2048`, since both ignore
  `--resolution`. Muse 1 uses `--resolution 2K`, the default.
- It logs the model id and billed cost to stderr. Keep those lines.
- Key: `OPEN_ROUTER_KEY` from the environment, `~/.env`, or the JSON file named
  by `$SECRET_BOX`.

**Fix a nearly-right panel by editing it.** Send it back as the only reference,
name one change, then list everything that stays, balloon words included. Recheck
the whole panel, because an edit can break something else. Each edit pushes the
colors a little more orange, so ease the saturation back before compositing.
Respin for a color or beard problem; editing those shifts the whole panel.

**Composite the page** at the contract geometry:

```bash
magick -size 1600x1600 xc:'#F7F0D4' \
  \( panel-1.png -resize 752x752! -shave 8x8 -bordercolor black -border 8 \) -geometry +32+32   -composite \
  \( panel-2.png -resize 752x752! -shave 8x8 -bordercolor black -border 8 \) -geometry +816+32  -composite \
  \( panel-3.png -resize 752x752! -shave 8x8 -bordercolor black -border 8 \) -geometry +32+816  -composite \
  \( panel-4.png -resize 752x752! -shave 8x8 -bordercolor black -border 8 \) -geometry +816+816 -composite \
  -quality 90 den-0NN.webp
```

If Muse drew its own frame or cream margin, crop that off the panel first; the
8 px shave doesn't always reach it.

## Check

Read every variant at full size before anyone else sees it.

1. **Reject bar:** Larry without his beard, or without exactly one claw and one
   paw; Igor without rainbow glasses or the green tee; garbled lettering. Which
   arm has the claw doesn't matter.
2. **Every prop and hand, panel by panel.** Does it read as what it is? Look for
   fused or melted objects, floating or extra parts, props merged into faces or
   glasses, extra fingers or limbs, impossible geometry. Record each one, and
   what you did about it, in the job entry.
3. **Across panels:** faces, room and light match side by side.
4. **Lettering:** every word and full stop, and the size and safe area in
   `contract.md`. Its 28 px floor is about 60 px on a raw 1600 px panel.
5. **At 190 px a panel:** the gag still reads.
6. **Geometry:** `./gutter/check-geometry.py den-0NN.webp` exits 0.
7. **Run log:** every strip panel shows a `meta/muse-image` model (1 or 2).
   Regenerate one that doesn't, unless the job asked for a one-call GPT page.

**Flagged is not shipped.** Listing a flaw is fine on the pick sheet. Once Igor
picks, try to remove every flaw on it before the PR: respin, paint it out with
`magick`, or make one edit. If one won't go, tell Igor what is left and what you
tried, in the reply and at the top of the PR, and let him decide. Never ship it
silently or call it fixed.

### Failure modes

| What you see                                                  | What to do                                                                                                                                                        |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Two claws, or none                                            | Use the claw-and-paw pair above, and budget a respin.                                                                                                             |
| Claw lying loose like a prop                                  | Say it is the END of his arm, joined to the sleeve at the wrist, and attach `larry-claw-ref.png`.                                                                 |
| Claw on the "wrong" arm                                       | Leave it. Respinning for the side grows a second claw.                                                                                                            |
| Claw with lobster legs                                        | Raise it, pincers up. A hanging claw grows legs.                                                                                                                  |
| Matched Crocs                                                 | "One BLUE and one YELLOW, never two of the same color."                                                                                                           |
| TECHNOLOGIST garbled or blank                                 | Attach Igor's anchor sheet and stage him large; it fails on small figures.                                                                                        |
| `0` lettered as `O`                                           | Write the word: "GYM: ZERO."                                                                                                                                      |
| Head cropped by a cinematic angle                             | Add the fully-in-frame line from the camera block.                                                                                                                |
| Muse refuses the prompt                                       | The script already retried once, free. Check for an armed character sheet before changing the wording. Then drop a reference, then soften the weapon in the text. |
| A supplied image to clone pushes a one-call page off the grid | Keep the image: attach it last as "staging only, its flat rendering is wrong". Re-ink the frames before cutting panels.                                           |

## Export and register

After the pick, save the page as `images/den/den-0NN.webp`, then:

```bash
./gutter/cut-panels.py images/den/den-0NN.webp     # writes den-0NN-p1.webp … -p4.webp beside it
./gutter/check-panels.py images/den/den-0NN.webp   # 800x800, every edge ≥ 97.5% border; exits 1 if not
```

Use the cutter, not a fixed crop: it finds each panel's real border.

Commit all five files, and put the strip first in `_data/den.json`. The
full-screen reader on `/the-den` opens the `panels` files listed there.

```json
{
  "num": 0,
  "title": "…",
  "blurb": "One line under the heading; also the video's share text",
  "date": "December 20, 2026",
  "img": "/images/den/den-0NN.webp",
  "alt": "…",
  "panels": [
    "/images/den/den-0NN-p1.webp",
    "/images/den/den-0NN-p2.webp",
    "/images/den/den-0NN-p3.webp",
    "/images/den/den-0NN-p4.webp"
  ]
}
```

Add `receipts_url` when there is a transcript gist. Then add
`{% include den_strip.html num="N" %}` above the newest strip in
`_d/the-den.md`.

## Cutouts

Float-right characters for posts (`_includes/image_float_right.html` and its
siblings). Make at least four.

```bash
SK=~/gits/chop-conventions/skills
$SK/gen-image/recraft_bg_remove.py balance    # is the token alive? check before rendering
$SK/image-explore/generate.py single --scene "<subject line in the house voice>" \
  --shirt "<SHIRT>" --output <name>.webp \
  --ref images/raccoon-nerd.webp --transparent --aspect 3:4
```

- `--transparent` renders on magenta and strips it through Recraft
  (`RECRAFT_API_TOKEN` in `~/.env`, about \$0.01). Read the eval lines on stderr:
  `interior_hole_px` above zero means holes in the character, so regenerate.
- The built-in style text (`gen-image/raccoon-style.txt`) describes Igor. For
  anyone else pass their `--ref` and a `--style`.
- **Dead Recraft token:** key the magenta with
  `gutter/chroma_key.py raw.png out.png`. Add `--solid` for a character, which
  protects the purple rim of the glasses, or `--sat 0.62 --grey` for charcoal
  props such as iron and chain. It leaves a faint pink fringe on fur, so
  re-strip with Recraft when the token works.
- **Muse snaps aspect ratios** (16:9 comes back 3:2). Center-crop to the ratio
  you want, then resize. Never squash.
- **The shirt says TECHNOLOGIST** unless Igor asks for another slogan. Then quote
  it, give the line break, and add "does NOT say TECHNOLOGIST".

When the pose matters, write your own prompt and call `openrouter-image.py` with
named references, as for a panel. Two wordings that hold:

- **Seated, no furniture drawn:** "He sits upright ON AN INVISIBLE OFFICE CHAIR
  at normal chair height… his lower legs hang STRAIGHT DOWN under his knees… He
  is NOT sitting on the floor, his legs are NOT stretched out in front of him,
  the soles of his Crocs do NOT face the camera."
- **New words on a picked render:** attach the picked raw image last as "THE
  PICKED RENDER of this exact image: keep his pose, camera, proportions, lighting
  and look… changing ONLY the shirt words".

### Felt scenes and sprites for interactive pages

A page that animates a scene needs the background, the figure and every prop in
one felt style. A felt cutout on flat vector art looks stuck on. Deliver:

- **The plate:** a 16:9 felt diorama with no characters and nothing the page
  draws itself. If the page animates water, the plate is sky only, or you get two
  horizons.
- **The figure:** a transparent cutout lit like the plate, holding nothing.
  Paws that will hold page props are closed fists clear of the body. Report pixel
  anchors for each hand, the head and anything the page lights.
- **Prop sprites:** one magenta sheet per family, split into one file each. "The
  objects FLOAT in front of the backdrop: NO cast shadows", with "a gap of
  magenta as wide as one object between each pair". Split any that touch at the
  emptiest column near the expected boundary, and keep the largest blob. A prop
  that carries a label needs a flat blank face with a raised rim, big enough to
  read at page scale.
- **A mock composite**, so Igor can judge the whole before the page is wired.

A hanging load reads as heavy when it hangs clear: one taut chain straight down
from the lowered fist to a ring below his feet, then each weight on its own short
drop, side by side in open air. The arm is pulled straight and that shoulder sits
a little low; the face stays calm.

## Video

Video animates a shipped strip; it never designs a panel. This section is what
to aim for and why. `video/README.md` has the commands in order.

| Way                                               | Use it for                                         | Price                                                                                   |
| ------------------------------------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------- |
| **Two panels a take**, Muse Video 2 on Meta's API | The default                                        | \$0.08 a second, so about \$2 a strip                                                   |
| **Panel by panel**, Gemini Omni                   | Landing exactly on the next panel, frame for frame | \$0.023 a second at 360p, \$0.07 at 720p; a Kling in-between is \$0.63 for 4 s, at 720p |

Either way, the balloons are the strip's own. They go on last: each pops up as
its speaker starts, and each drawn word appears as it is said.

### Two panels a take

`gutter/video/muse_video.py` sends one prompt and all the pictures, and gets back
a square 720p clip with hard cuts between the shots, voices and sound effects.
`gutter/video/assemble.py` cuts the takes together, puts Igor's own voice in and
works out the balloon times. `video/den-025/` has the prompts and the edit.

**Show what happens between the panels.** Ask what action produced the next
picture, and put it at the end of the shot before: Igor hauls out a megaphone,
Larry lifts him from the chair. It is part of the joke, not a pause. Skip it when
the strip hides the action on purpose.

**References**, in this order:

1. A sheet for each character: front, side and back in one image, both hands
   empty. Reuse `video/refs/larry-sheet.jpg` and `video/refs/igor-sheet.jpg`.
2. The prop the gag turns on, alone on a plain backdrop.
3. One picture per shot: the finished panel with its balloons removed and its
   border cropped off. Each shot opens on it, so fix it there first. A white kite
   string that was hard to see in the panel came out missing in take 1; redrawn
   as brown twine in the picture and named in the prompt, it held.

On Meta's own API the `@Image1` tags work. Every image needs a tag in the prompt,
and the script checks that.

**The prompt**, in order:

1. **The clip:** length, number of shots, set and light, and the look: "the
   gentle, handmade feel of stop-motion felt animation, with fuzzy wool fur".
   Give the characters a height ("about three feet tall"). Meta says to avoid
   "plush", "toy" and "small" for creatures, so don't paste the strip's style
   block.
2. **Who is who:** "Larry from @Image1 is the bearded raccoon: …", with his short
   canon, then the prop, with any lettering quoted and "already printed and
   unchanged through every shot".
3. **One paragraph per shot:** "Hard cut to shot 2, 6 to 9 seconds, which opens
   on @Image5. The camera is still." Then who does what, in order, and who says
   what.
4. **The end:** "Each line is spoken once, only by the character named." Then
   list every sound, and "No music."

**Lines.** Quote each line once, beside its speaker, and describe the voice where
that character first speaks: "in a calm, dry, kind older man's voice". These are
cartoon voices made from words. Send no voice samples, and never clone or imitate
Tori. Igor's lines are then replaced with Igor Pro (see "Voices" below), laid
where the mouth opens; Larry keeps the model's voice.

**Stop a line from starting early.** Give every cut and every line a time, open
each shot with a silent moment, and say "A mouth moves only while its own
character is speaking". When a shot has one speaker, say that the other one "says
nothing in this shot".

**The times are a guide, not a cut list.** Muse mostly cuts 1 to 3 s later than asked, and
the last shot pays for it, so give it slack. Read the real times off the finished
clip. About 10 s follows a script best and longer clips drift, which is why a take
is two panels and not four.

**Fix a small flaw by hand; respin for a big one.** A needle that swung past its
mark was held still with a patch from a good frame, which works because the camera
never moves. A line in the wrong shot needs a new take. Change only the sentences
that failed.

### Panel by panel with Omni

Each panel is one clip, and short in-between clips show the action that leads to
the next. `video/den-021/` and `video/den-027/` hold the prompts and specs of real
runs.

| Clip                           | Tool                                                              |
| ------------------------------ | ----------------------------------------------------------------- |
| Panel                          | `gutter/omni.py`: Gemini Omni on OpenRouter, 3–15 s               |
| In-between                     | `gutter/omni_direct.py`: Omni on the Gemini API, 3–10 s           |
| In-between that Omni dissolves | `gutter/omni.py --model kwaivgi/kling-v3.0-std --resolution 720p` |

In-betweens go to the Gemini API because Omni on OpenRouter fails when the first
and last frames differ. If a poll dies, pick the job up with
`--resume <job id>`; submitting again pays twice.

#### Panel clips

**Start from a balloon-free plate** (README, steps 2 and 3), because Omni redraws
lettering badly. `omni.py` centers the square panel on a 1280x720 cream page; a
crop would lose balloons or heads.

The prompt, in order:

1. **Frame:** "Animate this exact comic panel… a square comic panel with a black
   border, centered on a plain warm cream page. The page and border stay
   perfectly still… all motion happens INSIDE the square panel. Locked-off static
   camera, no zoom, no pan, no cut."
2. **Style, most important:** "a high-end 3D stop-motion render of handmade
   NEEDLE-FELTED plush toys… Keep exactly the look of the first frame."
3. **Characters:** short canon lines, "stays exactly on-model", the claw pair,
   and who is NOT in the panel. Pin the gag's props just as hard ("every robot
   keeps its phone pressed to the next head for the whole clip") or they drift.
4. **Action**, with the duration in the heading: one small gesture per speaker.
5. **No lettering:** "There are NO speech balloons… Never draw a speech balloon."
6. **Audio, in speaking order:** each speaker named with a voice, each line quoted
   with a pace ("in under two seconds"), then "Nothing else is spoken. No music."
   A wordless panel gets sound effects and "No speech".

**One long line per clip.** Two long lines come back swapped or as babble. Split
the panel into two clips from the same plate, each "ONE speaker only… X says
nothing", and give the first `--last <the plate>` so the cut doesn't show. Allow
about 3 s per 10 words, plus 1 s.

**Thoughts:** ask Omni for no voice, with "his MOUTH NEVER OPENS: he is THINKING,
not speaking", and lay the line in afterwards.

Small text such as TECHNOLOGIST is a smear at 360p. That's the resolution; don't
chase it.

#### Voices

`gutter/revoice.py` lays ElevenLabs lines over Omni's picture and keeps the
clip's own ambience.

- **Igor** is Igor Pro (`xBlr6Er6jnVgPIGgNJFO`); add `--inner` for a thought.
- **Larry** keeps Omni's voice. IgLarry (`xJLDwfCvntuBH4HXZstj`) returns 403 until
  Igor verifies it in ElevenLabs.
- **Tori** keeps Omni's voice.

Make the line before the clip and quote its exact words in the clip prompt, so
the mouth lands close. Place each line where the model's own voice starts. Split
a line with a pause into two files, one per phrase. Set `"lead": 0.3` in the mix,
which holds frame one so the first balloon has time to pop.

#### Balloons

`gutter/lettering_reveal.py SPEC.json`, run on the final mix so the words follow
the voice you hear. Its docstring documents the spec. What needs your eye:

- `"mode"` is `"full"` for a line said in an earlier clip and `"empty"` for one
  said later.
- A word after a pause shows early. Pin it with `"first"` or `"pins"`, using the
  voice onset plus the mix's `"lead"`. Use `"window"` when speakers get merged.
- Check the `*-words.png` it writes: magenta word boxes, cyan pop point.

For a clip that already has balloons drawn in, set `"pop": false`, or lay static
lettering over it with `gutter/lettering_overlay.py` and
`ffmpeg -filter_complex overlay=140:0`.

#### In-betweens

**A panel is where an action lands.** Ask what action produced each picture, and
animate that action so it ends exactly on the panel. No physical action, such as a
reaction or a time jump, means a hard cut. So does an action the strip hides on
purpose.

- **Plan first.** Write `shot-list.md` in the run dir before any video call, one
  block per transition: what the next panel shows that this one doesn't, the
  action that made it, what must read, the camera and the render. Copy
  `video/den-021/shot-list.md`. In-betweens have sound effects and no words.
- **Frames:** START is a balloon-free frame from the outgoing clip in `voiced/` at
  its trim end; END is the same from the next clip at its trim start.
- **When they differ a lot, make a midpoint keyframe.** One Muse edit of the END
  panel's plate: "Reproduce reference 1 EXACTLY… change ONLY this, it is the
  moment halfway through an action:". Then make two clips, START→MID and MID→END.
  It fixes the middle of the action, which the model otherwise invents.
- **Kling** moves the camera and walks the characters where Omni cross-dissolves,
  usually on a framing change. Watch it for dark spectacles, morphs and a claw on
  Igor.
- **Join** with `gutter/video/stitch.sh`: `+0.25` from a panel clip into its
  in-between, which also fades the balloon away, and a hard cut or `+0.15` out of
  it. Don't crossfade into a line that starts in the first 0.4 s; it eats the word.

### Check a video

Watch every clip with `gutter/video/watch.sh` before you build on it, and the
final again after:

- **Check speech with ASR**, since frames can't show swapped, dropped or babbled
  lines. Every line is said once, in its own shot, by the right mouth. Use whisperx
  `--model large-v3` when a line looks wrong.
- **Look for cheats:** a dissolve, a second claw or one on the wrong character,
  spectacles going dark, a prop with a missing part, someone moving backwards or
  leaving one side and returning on the other. Pull a suspect half-second at 12 fps
  full size, because a contact sheet hides a short dissolve.
- **The last second:** check that a prop told to stop has stopped.
- **Loudness:** effects sit under the dialogue. Lower a splash that is louder than
  the punchline with `-af volume=-6dB`.
- **Balloons:** each one clear of faces and of the prop the joke needs, and gone at
  its shot's cut.
