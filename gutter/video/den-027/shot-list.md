# Den #27 "I Am Now": shot list

Each panel is the END of an action. Panel clips (p1, p2, p3, p4a, p4b) carry the
lines; the in-betweens (b12*) show the action that makes panel 2. The final cut
is the `stitch.sh` line in the job entry. In-betweens are `omni_direct.py`
(Omni, first + last frame). The prompts that made everything are in `prompts/`.

## P1 → P2: the edit

- **In the picture (P2):** Larry is gone. A little blue robot stands on a step-ladder with a brush; the rain cloud in the framed picture is now a yellow sun on a blue sky; Igor's finger is on the brass button and his other paw is a thumbs-up.
- **Action that made it:** Igor presses the button. The robot trots in, climbs the ladder, paints the cloud over with sky-blue, then dabs in the sun.
- **Legibility:** the picture changes only under the brush. Blue first (the cloud goes), yellow second (the sun arrives). The tiny raccoon on the bridge is never painted over.
- **Camera:** P2 is a new framing with Larry out of it. That jump is a hard cut, as in the strip; every in-between is inside P2's framing, so nothing has to dissolve across a framing change.
- **Render:** three Muse keyframes edited from P2's clean plate: `m0` (rainy picture, empty ladder, finger hovering at the button), `m1` (rainy picture, robot up with a blue brush), `m2` (sky painted blue, no sun, yellow brush raised). Clips: `b12a` m0→m1 (press, robot climbs), `b12b` m1→m2 (paint the sky), `b12c` m2→P2 (dab the sun).
- **Rejected:** one 5 s clip m1→P2. The cloud faded out by itself and the tiny raccoon vanished and came back; the `m2` keyframe fixed both.

## P2 → P3: night

- **No bridge.** Nothing physical happens: it is later, Igor is in his nightcap. Hard cut.

## P3 → P4: morning

- **No bridge, on purpose.** The repaint happens while Igor sleeps and the strip keeps it off the page. Showing it would spend the reveal that "YOU WEREN'T EVEN THERE!" needs. Hard cut to morning.

## P4: the beat

- Two clips from the same plate. `p4a`: Igor only, "YOU WEREN'T EVEN THERE!", ending back on the plate's pose (`--last`). `p4b`: Larry only, a second of nothing, then the little claw wave from the portrait and "I AM NOW." The pause before the punchline is set by the trim of `p4b`, not by the model.

## The cut

```bash
stitch.sh final/den-027-i-am-now-inbetweens-360p.mp4 reveal/p1.mp4 bridges/b12a.mp4@0.2:3.6 bridges/b12b.mp4@0:3.0 bridges/b12c.mp4@0:2.8 reveal/p2.mp4@0:2.9 reveal/p3.mp4@0.1:5.25 reveal/p4a.mp4@0.3:2.6 reveal/p4b.mp4@1.4:4.3
```

Loudness before the stitch: Larry's Omni lines lifted 2 to 4 dB (`volume=4dB:enable='gte(t,3.2)'` on p1, whole clip on p3 and p4b), p2 down 3 dB, the two painting in-betweens up 8 dB.

The "I AM NOW." balloon sits over the bright window, which passes the paper test: its `rect` in `p4a.json`/`p4b.json` is a stack of 4 px strips whose left edge follows the balloon's own stroke.
