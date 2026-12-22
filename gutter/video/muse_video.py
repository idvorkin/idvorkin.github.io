#!/usr/bin/env python3
"""A whole strip as one clip with sound: Muse Video 2 on Meta's API, square, 720p.

    gutter/video/muse_video.py PROMPT.txt OUT.mp4 IMAGE... --duration 18 [--dry-run]
    gutter/video/muse_video.py --resume VIDEO_ID OUT.mp4

The images are @Image1, @Image2, ... in the order given, and the prompt must use
every one. --dry-run checks that and prints the price without calling the API.
The job id goes to OUT.id as soon as the job is accepted: if polling dies, pick the
job up with --resume, because submitting again pays twice.

Key: MODEL_API_KEY in the environment, and nowhere else. Never printed.
API: https://dev.meta.ai/docs/muse-video
"""

import argparse
import base64
import json
import mimetypes
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

BASE = "https://api.meta.ai/v1"
MODEL = "muse-video-2.0"
USD_PER_SECOND = 0.08  # list price at 720p, the only size
MIN_S, MAX_S = 4, 30
POLL_S = 15


def call(method: str, path: str, key: str, body: dict[str, Any] | None = None) -> bytes:
    req = urllib.request.Request(
        BASE + path,
        method=method,
        data=json.dumps(body).encode() if body else None,
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode(errors='replace')[:800]}")


def data_url(image: Path) -> str:
    mime = mimetypes.guess_type(image.name)[0] or sys.exit(f"unknown type: {image}")
    return f"data:{mime};base64," + base64.b64encode(image.read_bytes()).decode()


def request_body(prompt: str, images: list[Path], duration: int) -> dict[str, Any]:
    tags = {int(n) for n in re.findall(r"@Image(\d+)", prompt)}
    if tags != set(range(1, len(images) + 1)):
        sys.exit(f"the prompt tags {sorted(tags)}, but {len(images)} images were given")
    if not MIN_S <= duration <= MAX_S:
        sys.exit(f"duration must be {MIN_S} to {MAX_S} seconds")
    return {
        "model": MODEL,
        "prompt": prompt,
        "reference_images": [{"image_url": data_url(p)} for p in images],
        "duration": duration,
        "ratio": "1:1",
    }


def finish(video_id: str, out: Path, key: str) -> None:
    """Poll the job, then download it. Meta keeps a finished video for 30 days."""
    while True:
        job = json.loads(call("GET", f"/videos/{video_id}", key))
        if job["status"] not in ("queued", "in_progress"):
            break
        time.sleep(POLL_S)
    print(json.dumps({k: v for k, v in job.items() if k != "prompt"}))
    if job["status"] != "completed":
        sys.exit(1)
    out.write_bytes(call("GET", f"/videos/{video_id}/content", key))
    print(f"saved {out}")


def api_key() -> str:
    return os.environ.get("MODEL_API_KEY") or sys.exit("MODEL_API_KEY is not set")


def main() -> None:
    ap = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    ap.add_argument("paths", nargs="+", type=Path, metavar="PROMPT OUT IMAGE...")
    ap.add_argument("--duration", type=int, help="whole seconds, 4 to 30")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--resume", metavar="VIDEO_ID", help="then the only path is OUT")
    a = ap.parse_intermixed_args()

    if a.resume:
        if len(a.paths) != 1:
            ap.error("--resume takes one path, OUT.mp4")
        finish(a.resume, a.paths[0], api_key())
        return
    if len(a.paths) < 3 or a.duration is None:
        ap.error("needs PROMPT, OUT, at least one IMAGE, and --duration")
    prompt, out, *images = a.paths
    body = request_body(prompt.read_text(), images, a.duration)
    size = len(json.dumps(body)) / 1e6
    price = USD_PER_SECOND * a.duration
    print(f"{len(images)} images, {size:.1f} MB, {a.duration} s, ${price:.2f} at list")
    if a.dry_run:
        return
    key = api_key()
    job = json.loads(call("POST", "/videos", key, body))
    out.with_suffix(".id").write_text(job["id"])
    print(f"submitted {job['id']}", flush=True)
    finish(job["id"], out, key)


if __name__ == "__main__":
    main()
