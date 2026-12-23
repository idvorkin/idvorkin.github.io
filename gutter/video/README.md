# Den voiced video: the runbook

Commands only; `../recipe.md`, section "Video", says which way to pick and why.
Work in a scratch run dir. `G` is this repo's `gutter/`.

## Two panels a take with Muse

The default: Muse Video 2, two takes of 10 to 14 s. `den-025/` is the worked
example. A strip costs about \$2 of video, \$0.04 of pictures and about 35
ElevenLabs credits.

1. **Shot pictures.** Remove the balloons as in steps 1 to 3 of the Omni runbook
   below, then crop the border and scale up:
   `mkdir -p ref clips lines final && magick plate/pK.png -shave 9x9 -resize 1440x1440 -quality 93 ref/pK.jpg`.
   Count arms and claws. A slip in the picture stays in the whole shot, so fix it
   here with another \$0.01 edit.
2. **Other pictures:** `refs/larry-sheet.jpg` and `refs/igor-sheet.jpg`. A new
   character needs a front, side and back sheet first; check its back view, where
   Muse can mix up left and right.
3. **Prompts.** Copy `den-025/takeA.txt` (panels 1 and 2) and `takeB.txt` (3 and
   4), and edit them:
   - Give a time to the cut and to every line. Leave about 0.8 s of silence at the
     start of each shot, so a line never lands before its picture.
   - Put the in-between action in the same shot, after its last line: "Then,
     without a word, …". Allow 2 to 3 s, and end it where the next panel begins.
   - Name every sound the action makes.
   - End the strip on a silent look, at least 1 s.
4. **Render.** Check the tags and price with `--dry-run`, then drop it. Two takes
   can run side by side.

   ```bash
   MODEL_API_KEY="$(jq -r .MUSE_API_KEY "$SECRET_BOX")" \
     $G/video/muse_video.py takeA.txt clips/takeA.mp4 \
     $G/video/refs/larry-sheet.jpg $G/video/refs/igor-sheet.jpg \
     ref/p1.jpg ref/p2.jpg --duration 13 --dry-run
   ```

5. **Watch it:** `$G/video/watch.sh clips/takeA.mp4 watchA/ 0.25`, then Read
   `watchA/sheet-*.png`, `watchA/timeline.txt` and `watchA/cuts.txt`. Cuts and
   lines mostly come 1 to 3 s later than asked, so take every time from the clip.
   `$G/video/onsets.sh takeA takeB` says when each voice starts and stops.
6. **Repair, don't respin.** A missing action or a bad join is a new shot of 4 to
   5 s (\$0.32 to \$0.40), not a new take. Start it on the last frame before the
   gap ("The clip opens directly on @Image3, exactly as it is") and cut on the
   movement into the next panel; or start from an edited picture and end "exactly
   on @Image4". Ask for sounds and no voices.
   A prop that drifts while the camera is still can be held with a patch from a
   good frame; the circle is its center, then a point on its edge:

   ```bash
   ffmpeg -ss 16.5 -i clips/takeB.mp4 -frames:v 1 hold.png
   magick -size 720x720 xc:black -fill white -draw "circle 311,567 311,617" -blur 0x2 mask.png
   magick hold.png mask.png -alpha off -compose CopyOpacity -composite patch.png
   ffmpeg -i clips/takeB.mp4 -i patch.png -filter_complex "[0:v][1:v]overlay=0:0:enable='gte(t,16.5)'" \
     -c:v libx264 -crf 14 -preset slow -pix_fmt yuv420p -c:a copy clips/takeB-held.mp4
   ```

7. **Igor's lines:** `$G/revoice.py say xBlr6Er6jnVgPIGgNJFO "Line." lines/p1a.wav`,
   a file per phrase. Larry keeps the model's voice. Run each line through whisperx
   on a silence-padded copy. A swallowed word comes back with a pause written in:
   "So... what did it do, all week?"
8. **Cut.** Copy `den-025/edit.json`; `assemble.py`'s docstring explains it. Then
   `$G/video/assemble.py edit.json clips/cut.mp4`, which also writes
   `balloons.json`.
   - Start each line where the mouth opens. If the mouth moves for longer than the
     recorded line, give that piece a `"speed"` up to 1.6.
   - Send a balloon off with `"off"` before the action starts.
   - `"lift"` the action's sounds to about -25 dB, since Muse leaves them almost
     silent. Go under -35 beneath a line.
   - Aim for 20 to 25 s. The pause before a punchline comes from action, not
     waiting.
9. **Balloons:** `$G/video/pop_balloons.py balloons.json clips/cut.mp4 final/den-0NN-<slug>-720p.mp4`.
   Look at a frame at each balloon's pop and end; `"shift"` moves one off a face.
10. **Watch the final** the same way, then look at every cut at 12 fps.
11. **Ship.** The mp4 goes to idvorkin/blob `blog/den/` by PR from the
    idvorkin-ai-tools fork. Then a blog PR adds `video`, `video_poster`,
    `"video_width": 720` and `"video_height": 720` to the strip in
    `_data/den.json`. The poster is panel 1, so it can't give the joke away:
    `magick den-0NN-p1.webp -resize 720x720 -quality 82 den-0NN-video-poster.webp`.

## Panel by panel with Omni

The commands, in order, that turn a shipped Den strip into its voiced 360p
video. Why each step is the way it is lives in `../recipe.md` (section
"Video"); this page is only the sequence. `den-021/` holds every prompt and spec
of a real run: copy it, then edit the lines, rects and times. A strip without
in-betweens costs about \$0.45.

Keys come from `SECRET_BOX` (`OPEN_ROUTER_KEY`, `ELEVEN_API_KEY`). Work in a
scratch run dir; `G` is this repo's `gutter/`.

1. **Panels.** `magick images/den/den-0NN-pK.webp src/pK.png` for each panel.
2. **Bubble specs** (`pK.json`, see `den-021/`). One `rect` per bubble in
   800 px panel coordinates, holding only that bubble. A white prop under the
   balloon (a whiteboard) gets caught by the paper test: split the rect into a
   body rect above the prop plus a tail rect. Check the masks on magenta before
   spending anything.
3. **Clean plates**, \$0.01 each:
   `openrouter-image.py @prompts/plate-pK.txt plate/pK-edit.png --model muse --aspect 1:1 --ref src/pK.png`
   (chop-conventions `skills/gen-image`), then
   `$G/lettering_reveal.py --plate pK.json plate/pK-edit.png plate/pK.png`
   in a plain numpy/scipy/pillow env. Word the fill per panel (what is really
   behind the balloon).
4. **Igor's lines first**: `$G/revoice.py say xBlr6Er6jnVgPIGgNJFO "line" lines/pK.wav`.
   Split a line with a pause into two files. Run every line through Parakeet on
   a silence-padded copy before mixing; one-word lines come back wrong.
   ElevenLabs speaks faster than Omni's mouths: after step 6, if a line ends
   well before the model's speech does, re-make it with `--speed=0.75`–`0.8`.
5. **Omni**, one clip per panel, in parallel:
   `$G/omni.py plate/pK.png prompts/pK.txt --duration 4 --seed NN --out-dir clips --name pK`.
   Prompts follow the order in `recipe.md`, "Panel clips"; pin the gag's props and say who
   is NOT in the panel. About \$0.023 per second. A dead poll: `--resume <id>`.
6. **Where the model speaks**: `$G/video/onsets.sh p1 p2 p3 p4`.
7. **Mix** (`mix-pK.json`): each ElevenLabs line goes `"at"` the model's vocal
   onset; `"keep"` spans keep Larry's Omni voice; `"lead": 0.3`.
   `$G/revoice.py mix mix-pK.json`. A panel with no re-voiced line still gets
   a mix (keep only, no lines) for the lead.
8. **Reveal**: add `window`/`first`/`pins` (onset + 0.3) to `pK.json`, then
   `UV_CONSTRAINT=constraints.txt $G/lettering_reveal.py pK.json` with
   constraints `torch==2.5.1`, `torchaudio==2.5.1`, `transformers<4.50`.
   Check every `reveal/pK-words.png`.
9. **Loudness**: `ffmpeg -i reveal/pK.mp4 -af volumedetect -vn -f null -`. Omni's
   Larry usually comes out quieter than the ElevenLabs lines; lift it with, say,
   `-c:v copy -af "volume=6dB,alimiter=limit=0.95"`.
10. **In-betweens** (recipe.md, "In-betweens"). Write
    `shot-list.md` first (template: `den-021/shot-list.md`). For each transition
    with a physical action:
    `ffmpeg -ss T -i voiced/pK.mp4 -frames:v 1 -vf scale=1280:720 ends/bKKs.png` at
    the outgoing clip's trim end, and the same from `voiced/pK+1.mp4` at its trim
    start. When the two differ a lot, make a Muse midpoint (`den-021/prompts/mid-*.txt`,
    `--ref plate/pK+1.png` plus Larry's anchor sheet and claw ref), pillarboxed with
    `magick -size 1280x720 xc:'#F7F0D4' \( mid-sq.png -resize 720x720 \) -gravity center -composite mid.png`.
    Then, in parallel:
    `$G/omni_direct.py ends/b12s.png mid/m12.png prompts/b12a.txt bridges/b12a.mp4 --duration 4`
    (Gemini Omni on the Gemini API; OpenRouter's Omni fails first+last). Watch
    each one. Re-make a take that dissolves with Kling:
    `$G/omni.py ends/b12s.png prompts/b12a.txt --last mid/m12.png --no-pillarbox --model kwaivgi/kling-v3.0-std --resolution 720p --duration 4 --out-dir bridges --name b12a`.
11. **Stitch**, trimming each clip to its line:
    `$G/video/stitch.sh final/den-0NN-<slug>-voiced-360p.mp4 reveal/p1.mp4@1.4:3.6 …`.
    With in-betweens, `+0.25` crossfades a panel clip into its in-between and
    fades its balloon away. For example:
    `stitch.sh final/den-021-thinner-inbetweens-360p.mp4 reveal/p1.mp4@1.417:3.625 +0.25 bridges/b12a.mp4@0.3:4.04 bridges/b12b.mp4@0:3.0 +0.15 reveal/p2.mp4@0.125:3.042 +0.25 bridges/b23a.mp4 bridges/b23b.mp4@0:2.2 +0.15 reveal/p3.mp4@0.625:3.458 +0.25 bridges/b34a.mp4 bridges/b34b.mp4@0:3.4 +0.15 reveal/p4.mp4@0.5:3.917`
    Omni pads every clip with silence, so an untrimmed cut opens on dead air and
    has gaps of a few seconds between panels.
12. **Watch it** before shipping: `$G/video/watch.sh final/….mp4 watch/`, then
    Read `watch/sheet-*.png` (a time-stamped frame every 0.5 s) and
    `watch/timeline.txt` (loudness, words and cuts per 0.5 s). Look for dead air,
    a bubble up long before its words, voices more than ~4 LU apart, and
    blinks that fill a lens. For lips, crop the face from the clip at 5 fps.
13. **Ship** as above, without the width and height (the page assumes 640x360). The
    poster is panel 1 pillarboxed:
    `magick -size 1280x720 xc:'#F7F0D4' \( den-0NN-p1.webp -resize 720x720 \) -gravity center -composite -quality 82 den-0NN-video-poster.webp`.
