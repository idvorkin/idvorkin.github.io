#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""Pop a strip's own balloons into a finished multi-shot video, words as spoken.

    gutter/video/pop_balloons.py SPEC.json CLIP.mp4 OUT.mp4

Each balloon is cut out of the shipped panel, pops in just before its first word,
gains each drawn word at its time, and goes at "end". The sound is copied
untouched. For square clips whose shots open on the strip's panels
(muse_video.py). assemble.py writes the spec. lettering_reveal.py is the one-panel-per-clip version.

SPEC (panel paths relative to the spec; coordinates are video pixels, seconds
are video time; den-028/balloons.json is a full one):
{
  "balloons": [
    {"panel": "../../../images/den/den-028-p3.webp",
     "rect": [30, 5, 300, 225],     # x0, y0, x1, y1: holds only this balloon
     "text": "FORGET IT.",          # as drawn
     "lines": [2],                  # optional: words on each drawn line; give it
                                    #   when the split into words comes out wrong
     "at": [9.72, 10.2],            # when each word is said
     "shot": 9.5, "end": 12.9,      # its shot's start; when the balloon goes
     "shift": [-20, 0],             # optional: move it off a face
     "dots": true,                  # optional: keep a thought's trailing bubbles
     "fade": 0.25}                  # optional: fade out instead of cutting
  ],
  "border": 9, "crf": 22            # optional: panel border to shave, x264 quality
}
"""

import json
import subprocess
import sys
from dataclasses import dataclass
from fractions import Fraction
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from lettering_reveal import (  # noqa: E402
    POP_S,
    ease_out_back,
    ink_in,
    scale_about,
    word_boxes,
)

K = 2  # balloons are cut out at twice the video's size, then scaled down
Box = tuple[int, int, int, int]  # x0, y0, x1, y1
SETTLE_S = 0.4  # after the last word, show the drawn lettering whole


@dataclass
class Balloon:
    at: list[float]
    shot: float
    end: float
    fade: float
    alpha: np.ndarray
    full: np.ndarray  # the balloon as drawn
    blank: np.ndarray  # the same, lettering painted out
    words: list[np.ndarray]  # one mask per word
    tail: tuple[float, float]  # y, x of the point it grows from

    def draw(self, frame: np.ndarray, t: float) -> np.ndarray:
        first = self.at[0]
        start = max(first - POP_S, self.shot)
        if not start <= t < self.end:
            return frame
        said = np.zeros(self.alpha.shape, np.float32)
        for word, at in zip(self.words, self.at):
            if t >= at - 0.02:  # half a frame
                said = np.maximum(said, word)
        if t >= self.at[-1] + SETTLE_S:
            said[:] = 1
        layer = self.blank * (1 - said[..., None]) + self.full * said[..., None]
        alpha = self.alpha
        if t < first:
            s = ease_out_back((t - start) / (first - start))
            layer = scale_about(layer, s, *self.tail)
            alpha = scale_about(alpha, s, *self.tail)
        if self.fade and t > self.end - self.fade:
            alpha = alpha * (self.end - t) / self.fade
        return frame * (1 - alpha[..., None]) + layer * alpha[..., None]


def balloon_mask(img: np.ndarray, rect: list[int], dots: bool) -> np.ndarray:
    """The largest white shape in rect, with its lettering and drawn outline.

    "dots" adds the small white shapes outside it."""
    x0, y0, x1, y1 = (v * K for v in rect)
    white = (img.min(axis=2) > 205) & (np.ptp(img.astype(int), axis=2) < 30)
    m = np.zeros(white.shape, bool)
    m[y0:y1, x0:x1] = white[y0:y1, x0:x1]
    m = ndi.binary_opening(m, iterations=2)
    lab, n = ndi.label(m)
    if not n:
        sys.exit(f"no balloon in rect {rect}")
    sizes = ndi.sum(m, lab, range(1, n + 1))
    m = lab == 1 + int(np.argmax(sizes))
    if dots:
        inside = ndi.binary_fill_holes(m)
        for i in range(1, n + 1):
            if sizes[i - 1] > 40 and not inside[lab == i].any():
                m |= lab == i
    soft_edge = ndi.binary_dilation(m, iterations=3) & (img.min(axis=2) > 120)
    return ndi.binary_dilation(ndi.binary_fill_holes(m | soft_edge), iterations=5)


def split_by_line(ink: np.ndarray, per_line: list[int]) -> list[Box]:
    """A box per word: even lines, each split at its widest gaps."""
    rows = np.flatnonzero(ink.any(axis=1))
    top, bottom = int(rows[0]), int(rows[-1]) + 1
    height = (bottom - top) / len(per_line)
    profile = ndi.gaussian_filter1d(ink.sum(axis=1).astype(float), 2)
    edges = [top]
    for i in range(1, len(per_line)):  # the emptiest row near each even split
        lo = int(top + (i - 0.35) * height)
        hi = int(top + (i + 0.35) * height)
        edges.append(lo + int(np.argmin(profile[lo:hi])))
    edges.append(bottom)
    boxes: list[Box] = []
    for y0, y1, words in zip(edges, edges[1:], per_line):
        xs = np.flatnonzero(ink[y0:y1].any(axis=0))
        gaps = np.diff(xs)
        splits = np.sort(np.argsort(-gaps, kind="stable")[: words - 1])
        starts = [xs[0], *xs[splits + 1]]
        ends = [*xs[splits], xs[-1]]
        boxes += [(int(a), y0, int(b), y1) for a, b in zip(starts, ends)]
    return boxes


def whole_letters(ink: np.ndarray, boxes: list[Box]) -> list[np.ndarray]:
    """One mask per word, made of whole letters: a G keeps its tail when the next
    line sits close under it."""
    rows = sorted({(b[1], b[3]) for b in boxes})
    usual = float(np.median([b - a for a, b in rows]))
    shapes, _ = ndi.label(ink, np.ones((3, 3)))
    owner = np.zeros(ink.shape, np.int32)  # which word each inked pixel belongs to
    for i, where in enumerate(ndi.find_objects(shapes), 1):
        shape = shapes[where] == i
        y, x, tall = where[0].start, where[1].start, shape.shape[0]
        overlap = [shape[max(0, a - y) : max(0, b - y)].sum() for a, b in rows]
        parts = [(0, tall, int(np.argmax(overlap)))]
        if tall > 1.6 * usual:  # letters of two lines that touch: cut between them
            parts = [
                (max(0, a - y), min(tall, b - y), k)
                for k, (a, b) in enumerate(rows)
                if overlap[k]
            ]
        middle = x + shape.shape[1] / 2
        for p, q, k in parts:
            on_line = [j for j, b in enumerate(boxes) if (b[1], b[3]) == rows[k]]
            word = min(
                on_line,
                key=lambda j: max(boxes[j][0] - middle, middle - boxes[j][2], 0),
            )
            owner[where][p:q][shape[p:q]] = word + 1
    far, (ny, nx) = ndi.distance_transform_edt(owner == 0, return_indices=True)
    grown = np.where(far <= 6, owner[ny, nx], 0)
    return [grown == w for w in range(1, len(boxes) + 1)]


def paint_out(img: np.ndarray, ink: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """Cover the lettering with the balloon's own flat white."""
    inner = ndi.binary_erosion(mask, iterations=16)
    grown = ndi.binary_dilation(ink, iterations=12) & inner
    out = img.copy()
    out[grown] = np.median(img[inner & ~grown], axis=0)
    return out


def load(b: dict[str, Any], base: Path, size: int, border: int) -> Balloon:
    panel = Image.open(base / b["panel"]).convert("RGB")
    w, h = panel.size
    panel = panel.crop((border, border, w - border, h - border))
    img = np.asarray(panel.resize((size * K, size * K), Image.Resampling.LANCZOS))
    drawn = b["text"].split()
    if len(drawn) != len(b["at"]):
        sys.exit(f"{b['text']!r}: {len(drawn)} words but {len(b['at'])} times")
    dx, dy = b.get("shift", [0, 0])

    def place(a: np.ndarray) -> np.ndarray:
        """Scale a full-size layer to the video and move it by the balloon's shift."""
        small = Image.fromarray(a.astype(np.uint8)).resize(
            (size, size), Image.Resampling.LANCZOS
        )
        moved = (dy, dx) + (0,) * (a.ndim - 2)
        return ndi.shift(np.asarray(small).astype(np.float32), moved, order=1)

    mask = balloon_mask(img, b["rect"], b.get("dots", False))
    ink = ink_in(img, mask)
    if "lines" in b:
        if sum(b["lines"]) != len(drawn):
            sys.exit(f"{b['text']!r}: {len(drawn)} words but lines {b['lines']}")
        how, boxes = "split by line", split_by_line(ink, b["lines"])
    else:
        how, boxes = word_boxes(ink, len(drawn))
    print(f"{b['text']} | {how}")
    words = [place(m * 255) / 255 for m in whole_letters(ink, boxes)]
    ys, xs = np.nonzero(mask)
    return Balloon(
        at=b["at"],
        shot=b["shot"],
        end=b["end"],
        fade=b.get("fade", 0),
        alpha=place(ndi.gaussian_filter(mask.astype(float), 1) * 255) / 255,
        full=place(img),
        blank=place(paint_out(img, ink, mask)),
        words=words,
        tail=(ys.max() / K + dy, xs[ys == ys.max()].mean() / K + dx),
    )


def probe(clip: Path) -> tuple[int, str]:
    """The clip's side in pixels and its frame rate."""
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries"]
        + ["stream=width,height,r_frame_rate", "-of", "json", str(clip)],
        check=True,
        capture_output=True,
        text=True,
    ).stdout
    s = json.loads(out)["streams"][0]
    if s["width"] != s["height"]:
        sys.exit(f"{clip} is {s['width']}x{s['height']}, not square")
    return s["width"], s["r_frame_rate"]


def main() -> None:
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    spec_path, clip, out = (Path(p) for p in sys.argv[1:])
    spec = json.loads(spec_path.read_text())
    size, rate = probe(clip)
    fps = float(Fraction(rate))
    balloons = [
        load(b, spec_path.parent, size, spec.get("border", 9)) for b in spec["balloons"]
    ]
    raw = ["-f", "rawvideo", "-pix_fmt", "rgb24"]
    dec = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", str(clip), *raw, "-"], stdout=subprocess.PIPE
    )
    enc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", *raw, "-s", f"{size}x{size}", "-r", rate]
        + ["-i", "-", "-i", str(clip), "-map", "0:v", "-map", "1:a", "-c:a", "copy"]
        + ["-c:v", "libx264", "-crf", str(spec.get("crf", 22)), "-preset", "slow"]
        + ["-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)],
        stdin=subprocess.PIPE,
    )
    assert dec.stdout and enc.stdin
    n = 0
    while len(buf := dec.stdout.read(size * size * 3)) == size * size * 3:
        frame = np.frombuffer(buf, np.uint8).reshape(size, size, 3).astype(np.float32)
        for b in balloons:
            frame = b.draw(frame, n / fps)
        enc.stdin.write(frame.clip(0, 255).astype(np.uint8).tobytes())
        n += 1
    enc.stdin.close()
    if dec.wait() or enc.wait():
        sys.exit("ffmpeg failed")
    print(f"wrote {out}, {n} frames")


if __name__ == "__main__":
    main()
