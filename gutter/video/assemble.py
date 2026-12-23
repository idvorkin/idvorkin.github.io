#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow", "soundfile"]
# ///
"""Cut Muse takes into one clip: Igor's own lines in, balloon times out.

    gutter/video/assemble.py EDIT.json CLIP.mp4

Writes CLIP.mp4, and balloons.json beside EDIT.json for pop_balloons.py. Each
take's voices are split from its other sound once, with demucs, into stems/
beside EDIT.json. The model's voices are dropped unless a line keeps them.

EDIT (paths relative to it; every time is seconds in the TAKE, so a line stays on
its mouth when the cut changes; den-025/edit.json is a full one):
{
  "takes": {"A": "clips/takeA.mp4"},
  "shots": [                       # one list of pieces per shot
    [{"take": "A", "from": 0.2, "to": 5.9},
     {"take": "A", "from": 5.9, "to": 7.4,
      "speed": 1.3,                # optional: hurry a slow stretch
      "blend": true,               # optional: ease out of the piece before, for
                                   #   a take that carries on from its last frame
      "hold": 0.6}]],              # optional: hold the last frame, seconds
  "lift": [["A", 6.4, 7.5, -28]],  # take, from, to, dB: bring an action's sound to
                                   #   this level (speech is at -17)
  "balloons": [
    {"panel": "ref/p1.webp", "rect": [27, 14, 266, 199], "lines": [1, 2, 1],
     "said": [["LARRY.", "A", 1.04, "lines/p1a.wav"],     # his recorded line
              ["PUSH THE BUTTON.", "A", 1.98, "lines/p1b.wav"]],
     "off": 5.85},                 # optional: when the balloon goes; default, the
                                   #   end of its shot
    {"panel": "ref/p1.webp", "rect": [434, 24, 699, 211], "lines": [3, 1],
     "said": [["ONLY YOU ARE ALLOWED.", "A", 3.96, 5.56]]}  # keep the model's voice
  ]
}
"panel", "rect", "lines", "shift", "dots" and "fade" are pop_balloons.py's.
"""

import json
import re
import subprocess
import sys
from collections.abc import Iterator
from dataclasses import dataclass
from fractions import Fraction
from pathlib import Path
from typing import Any

import numpy as np
import soundfile as sf

sys.path[:0] = [str(Path(__file__).resolve().parents[i]) for i in (0, 1)]
from pop_balloons import probe  # noqa: E402
from revoice import DEMUCS  # noqa: E402

SR = 44100
SPEECH_DB = -17.0
ROOM_DB = -52.0  # one soft room under every shot, so cuts don't drop to silence
LOUDNESS = -16.0  # LUFS, the whole clip
EDGE = 0.12  # each piece's sound overlaps the next by this much
NICE = ["nice", "-n", "19", "env", "OMP_NUM_THREADS=2", "MKL_NUM_THREADS=2"]


@dataclass
class Piece:
    take: str
    start: float
    end: float
    speed: float
    hold: float
    blend: bool
    shot: int
    at: float = 0.0  # where it starts in the finished clip
    length: float = 0.0


@dataclass
class Take:
    clip: Path
    voices: np.ndarray
    rest: np.ndarray  # everything but the voices


def gain(db: float) -> float:
    return 10 ** (db / 20)


def db(x: float) -> float:
    return 20 * float(np.log10(max(x, 1e-6)))


def rms(x: np.ndarray, seconds: float) -> np.ndarray:
    """Loudness of a sliding window."""
    w = min(int(seconds * SR), len(x))
    total = np.cumsum(np.concatenate([[0.0], (x**2).mean(axis=1)]))
    return np.sqrt(np.maximum(total[w:] - total[:-w], 0) / w)


def span(x: np.ndarray, start: float, end: float) -> np.ndarray:
    return x[max(0, round(start * SR)) : round(end * SR)]


def at_speech_level(x: np.ndarray) -> np.ndarray:
    r = rms(x, 0.05)
    spoken = r[r > r.max() * 0.1]
    return x * gain(SPEECH_DB - db(float(np.sqrt((spoken**2).mean()))))


def stereo(path: Path) -> np.ndarray:
    x, rate = sf.read(path, always_2d=True)
    if rate != SR:
        sys.exit(f"{path} is {rate} Hz, not {SR}")
    return np.repeat(x, 2, axis=1) if x.shape[1] == 1 else x


def split_voices(clip: Path, stems: Path) -> Take:
    out = stems / "htdemucs" / clip.stem
    if not (out / "vocals.wav").exists():
        stems.mkdir(parents=True, exist_ok=True)
        wav = stems / f"{clip.stem}.wav"
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(clip)]
            + ["-ar", str(SR), "-ac", "2", str(wav)],
            check=True,
        )
        subprocess.run(
            [*NICE, *DEMUCS, "-n", "htdemucs", "--two-stems", "vocals"]
            + ["-o", str(stems), str(wav)],
            check=True,
        )
    return Take(clip, stereo(out / "vocals.wav"), stereo(out / "no_vocals.wav"))


def lift(x: np.ndarray, start: float, end: float, to: float) -> np.ndarray:
    """Bring the loudest 0.4 s between start and end to a level, easing in and out."""
    up = min(to - db(float(rms(span(x, start, end), 0.4).max())), 30)
    ramp = np.interp(
        np.arange(len(x)) / SR, [start - 0.15, start, end, end + 0.15], [0, up, up, 0]
    )
    return x * (10 ** (ramp / 20))[:, None]


def faster(x: np.ndarray, speed: float) -> np.ndarray:
    if speed == 1:
        return x
    raw = ["-f", "f32le", "-ar", str(SR), "-ac", "2"]
    out = subprocess.run(
        ["ffmpeg", "-v", "error", *raw, "-i", "-", "-af", f"atempo={speed}", *raw, "-"],
        input=x.astype(np.float32).tobytes(),
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(out, np.float32).reshape(-1, 2).astype(float)


def lay(mix: np.ndarray, x: np.ndarray, at: float, fade: float) -> None:
    """Add x to the mix at a time, faded at both ends."""
    if at < 0:
        x, at = x[round(-at * SR) :], 0
    n = min(int(fade * SR), len(x) // 2)
    ramp = np.sin(np.linspace(0, np.pi / 2, n))[:, None]
    x = x.copy()
    x[:n] *= ramp
    x[len(x) - n :] *= ramp[::-1]
    i = round(at * SR)
    room = mix[i : i + len(x)]
    room += x[: len(room)]


def soft_room(n: int) -> np.ndarray:
    """Quiet brown noise."""
    f = np.fft.rfftfreq(n, 1 / SR)[:, None]
    tone = np.fft.rfft(np.random.default_rng(4).standard_normal((n, 2)), axis=0)
    tone *= np.where(f > 40, 1 / np.maximum(f, 40), 0) * (f < 2500)
    x = np.fft.irfft(tone, n, axis=0)
    return x / np.sqrt((x**2).mean()) * gain(ROOM_DB)


def loudness(wav: Path) -> float:
    log = subprocess.run(
        ["ffmpeg", "-nostats", "-i", str(wav), "-af", "ebur128", "-f", "null", "-"],
        capture_output=True,
        text=True,
    ).stderr
    return float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", log)[-1])


class Edit:
    def __init__(self, path: Path) -> None:
        self.base = path.parent
        self.spec: dict[str, Any] = json.loads(path.read_text())
        clips = {k: self.base / v for k, v in self.spec["takes"].items()}
        sizes = {probe(c) for c in clips.values()}
        if len(sizes) != 1:
            sys.exit(f"the takes differ in size or frame rate: {sizes}")
        self.size, self.rate = sizes.pop()
        self.fps = float(Fraction(self.rate))
        self.takes = {k: split_voices(c, self.base / "stems") for k, c in clips.items()}
        for take, start, end, to in self.spec.get("lift", []):
            self.takes[take].rest = lift(self.takes[take].rest, start, end, to)
        self.pieces = [
            Piece(
                take=p["take"],
                start=p["from"],
                end=p["to"],
                speed=p.get("speed", 1),
                hold=p.get("hold", 0),
                blend=p.get("blend", False),
                shot=i,
            )
            for i, shot in enumerate(self.spec["shots"])
            for p in shot
        ]
        n = 0
        for p in self.pieces:
            shown = len(self.frame_numbers(p))
            p.at, p.length = n / self.fps, shown / self.fps
            n += shown
        self.total = n / self.fps
        shots = range(len(self.spec["shots"]))
        self.cuts = [next(p.at for p in self.pieces if p.shot == i) for i in shots]

    def frame_numbers(self, p: Piece) -> list[int]:
        """Which frames of the take this piece shows."""
        a, b = round(p.start * self.fps), round(p.end * self.fps)
        shown = [a + int(i * p.speed) for i in range(int((b - a) / p.speed))]
        return shown + [b - 1] * round(p.hold * self.fps)

    def find(self, take: str, t: float) -> tuple[float, int]:
        """A time in a take -> the time in the finished clip, and its shot."""
        for p in self.pieces:
            if p.take == take and p.start - 0.03 <= t <= p.end + 0.03:
                return p.at + (t - p.start) / p.speed, p.shot
        sys.exit(f"{take} at {t} s is not in any shot")

    def pictures(self) -> Iterator[np.ndarray]:
        last: np.ndarray | None = None
        for p in self.pieces:
            numbers = self.frame_numbers(p)
            a, b = numbers[0], numbers[-1]
            raw = subprocess.run(
                ["ffmpeg", "-v", "error", "-i", str(self.takes[p.take].clip)]
                + ["-vf", f"trim=start_frame={a}:end_frame={b + 1}"]
                + ["-fps_mode", "passthrough"]  # else ffmpeg pads the start
                + ["-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                capture_output=True,
                check=True,
            ).stdout
            film = np.frombuffer(raw, np.uint8).reshape(-1, self.size, self.size, 3)
            if len(film) <= b - a:
                sys.exit(f"{p.take} ends before {p.end} s")
            before = last
            for i, number in enumerate(numbers):
                last = film[number - a]
                if p.blend and before is not None and i < 4:
                    w = (i + 1) / 5
                    yield (w * last + (1 - w) * before).astype(np.uint8)
                else:
                    yield last

    def balloons(self, mix: np.ndarray) -> list[dict[str, Any]]:
        """Lay every line into the mix; return the balloons with their word times."""
        out = []
        for b in self.spec["balloons"]:
            words: list[str] = []
            at: list[float] = []
            for text, take, start, source in b["said"]:
                begins, _ = self.find(take, start)
                if isinstance(source, str):
                    voice = stereo(self.base / source)
                    seconds = len(voice) / SR - 0.1
                    lay(mix, at_speech_level(voice), begins, 0.01)
                else:
                    voice = span(self.takes[take].voices, start - 0.08, source + 0.18)
                    seconds = source - start
                    lay(mix, at_speech_level(voice), begins - 0.08, 0.015)
                spoken = text.split()
                letters = [len(w) + 1 for w in spoken]
                for i in range(len(spoken)):
                    share = sum(letters[:i]) / sum(letters)
                    at.append(round(begins + seconds * share, 2))
                words += spoken
            _, take, start, _ = b["said"][0]
            shot = self.find(take, start)[1]
            if "off" in b:
                end = self.find(b["said"][-1][1], b["off"])[0]
            else:
                end = [*self.cuts, self.total + 1][shot + 1] - 0.01
            kept = {k: v for k, v in b.items() if k not in ("said", "off")}
            times = {"at": at, "shot": round(self.cuts[shot], 4), "end": round(end, 4)}
            out.append({**kept, "text": " ".join(words), **times})
        return out

    def rooms(self, mix: np.ndarray) -> None:
        """Lay in every piece's own sound, voices taken out."""
        for p in self.pieces:
            e = EDGE * p.speed
            x = faster(span(self.takes[p.take].rest, p.start - e, p.end + e), p.speed)
            x = x[: round((p.length + 2 * EDGE) * SR)]
            lay(mix, x, p.at - min(EDGE, p.start / p.speed), 0.2)


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    path, clip = Path(sys.argv[1]), Path(sys.argv[2])
    edit = Edit(path)
    mix = soft_room(round(edit.total * SR) + 1)
    edit.rooms(mix)
    balloons = edit.balloons(mix)
    wav = clip.with_suffix(".wav")
    clip.parent.mkdir(parents=True, exist_ok=True)
    sf.write(wav, mix * 0.5, SR, subtype="FLOAT")
    sf.write(wav, mix * 0.5 * gain(LOUDNESS - loudness(wav)), SR, subtype="FLOAT")
    enc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24"]
        + ["-s", f"{edit.size}x{edit.size}", "-r", edit.rate, "-i", "-", "-i", str(wav)]
        + ["-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p"]
        + ["-af", "alimiter=limit=0.84:level=false", "-ar", "48000"]
        + ["-c:a", "aac", "-b:a", "192k", "-shortest", str(clip)],
        stdin=subprocess.PIPE,
    )
    assert enc.stdin
    for picture in edit.pictures():
        enc.stdin.write(picture.tobytes())
    enc.stdin.close()
    if enc.wait():
        sys.exit("ffmpeg failed")
    wav.unlink()
    spec = {"balloons": balloons, "border": edit.spec.get("border", 9), "crf": 20}
    (edit.base / "balloons.json").write_text(json.dumps(spec, indent=2) + "\n")
    print(f"wrote {clip}, {edit.total:.2f} s, cuts {[round(c, 2) for c in edit.cuts]}")


if __name__ == "__main__":
    main()
