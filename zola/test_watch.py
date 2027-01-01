"""Tests for the preview loop (watch.py) on the system they run on, inotify on
Linux and kqueue on macOS: `just serve` has to notice every kind of save there,
rest when nothing was saved, and take its server with it when it dies.

Each test runs the real watch.py over a small site and reads what it serves.

Run: uv run --with pytest pytest zola/test_watch.py
"""

import os
import shutil
import signal
import socket
import subprocess
import time
import urllib.error
import urllib.request
from collections.abc import Callable, Iterator
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent
ZOLA = shutil.which("zola") or str(Path.home() / ".local/bin/zola")
WAIT = 30  # s; a rebuild of this site takes under one


@pytest.fixture(scope="session")
def python() -> str:
    """The script env's own interpreter, as preview.sh runs it: `uv run` would
    stay between the test's signal and the loop."""
    loop = str(HERE / "watch.py")
    subprocess.run(["uv", "sync", "-q", "--script", loop], check=True)
    found = subprocess.check_output(["uv", "python", "find", "--script", loop])
    return found.decode().strip()


def write(p: Path, body: str) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(body)


def post(link: str, body: str) -> str:
    return f"---\ntitle: T\npermalink: {link}\n---\n\n{body}\n"


def git(site: Path, *args: str) -> None:
    who = ["-c", "user.email=t@t", "-c", "user.name=t"]
    subprocess.run(
        ["git", "-C", str(site), *who, *args], check=True, capture_output=True
    )


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class Preview:
    def __init__(self, tmp: Path, python: str, **more: str):
        self.site, self.port = tmp / "site", free_port()
        self.log = tmp / "log"
        work = tmp / "work"
        # A ready back-links index, so no preview here compiles the Rust builder.
        write(work / "bbl/back-links.json", "{}")
        env = {
            **os.environ,
            "SRC": str(self.site),
            "WORK": str(work),
            "OUT": str(work / "public"),
            "BASE_URL": f"http://127.0.0.1:{self.port}",
            "ZOLA": ZOLA,
            "BRANCH": "feature",
            "PR_NUMBER": "1",  # known, so no preview here asks GitHub for it
            "CONVERT_PY": "1",
            "PAGEFIND": "",
            "JEKYLL_CONFIG": "_config.yml",
            **more,
        }
        with self.log.open("w") as log:
            self.loop = subprocess.Popen(
                [python, HERE / "watch.py", str(self.port)],
                env=env,
                stdout=log,
                stderr=subprocess.STDOUT,
                start_new_session=True,
            )

    def get(self, path: str) -> str | None:
        """The page's text, or None when there is no page or no server."""
        url = f"http://127.0.0.1:{self.port}{path}"
        try:
            with urllib.request.urlopen(url, timeout=5) as r:
                return r.read().decode()
        except (urllib.error.URLError, ConnectionError, TimeoutError):
            return None

    def until(self, what: str, met: Callable[[], bool]) -> None:
        end = time.monotonic() + WAIT
        while not met():
            assert time.monotonic() < end, f"{what}: not yet\n{self.log.read_text()}"
            time.sleep(0.05)

    def shows(self, path: str, text: str) -> None:
        self.until(f"{path} shows {text!r}", lambda: text in (self.get(path) or ""))

    def rebuilds(self) -> list[str]:
        """The files each rebuild so far says it came after."""
        lines = self.log.read_text().splitlines()
        return [x.split(" after ")[1] for x in lines if x.startswith("rebuilt")]

    def rename_over(self, p: Path, body: str) -> None:
        """Save as most editors do: a new file, renamed over the old one."""
        tmp = p.with_name(f".{p.name}.tmp")
        write(tmp, body)
        tmp.rename(p)


def small_site(tmp_path: Path) -> Path:
    site = tmp_path / "site"
    for d in "_d _posts _td _ig66 _test _data _includes images".split():
        (site / d).mkdir(parents=True)
    write(site / "_config.yml", "url: https://idvork.in\n")
    write(site / "_data/search_pins.yml", "[]\n")
    write(site / "_layouts/post.html", "<body>{{ content }}</body>")
    write(site / "_includes/note.html", "a note")
    write(site / "index.md", post("/", "home"))
    write(site / "_d/one.md", post("/one", "first"))
    write(site / "images/deep/pic.svg", "<svg>first</svg>")
    # Above git's 32 KB line between reading a file and mapping it into memory.
    shutil.copy(HERE.parent / "images/Cache_01-1.png", site / "images")
    git(site, "init", "-q", "-b", "main")
    git(site, "add", ".")
    git(site, "commit", "-qm", "main")
    git(site, "update-ref", "refs/remotes/origin/main", "HEAD")
    git(site, "checkout", "-qb", "feature")
    return site


def stop(p: Preview) -> None:
    try:
        os.killpg(p.loop.pid, signal.SIGKILL)
    except (ProcessLookupError, PermissionError):
        pass  # all gone; macOS says EPERM while the dead loop is not reaped
    p.loop.wait()


@pytest.fixture
def preview(tmp_path: Path, python: str) -> Iterator[Preview]:
    small_site(tmp_path)
    p = Preview(tmp_path, python)
    p.until("the start", lambda: p.loop.poll() is not None or bool(p.get("/one")))
    assert p.loop.poll() is None, f"the loop died:\n{p.log.read_text()}"
    yield p
    stop(p)


def test_every_kind_of_save_is_served(preview: Preview):
    site, one = preview.site, preview.site / "_d/one.md"

    one.write_text(post("/one", "saved in place"))
    preview.shows("/one", "saved in place")

    # The second save has to be seen on the file the first one brought.
    for text in ("renamed over", "renamed over again"):
        preview.rename_over(one, post("/one", text))
        preview.shows("/one", text)
    one.write_text(post("/one", "in place after a rename"))
    preview.shows("/one", "in place after a rename")

    write(site / "_d/two.md", post("/two", "a new post"))
    preview.shows("/two", "a new post")
    (site / "_d/two.md").write_text(post("/two", "the new post, edited"))
    preview.shows("/two", "the new post, edited")
    (site / "_d/two.md").unlink()
    preview.until("/two is gone", lambda: "edited" not in (preview.get("/two") or ""))

    write(site / "images/new/deeper/pic.svg", "<svg>new folder</svg>")
    preview.shows("/images/new/deeper/pic.svg", "new folder")
    (site / "images/new/deeper/pic.svg").write_text("<svg>edited there</svg>")
    preview.shows("/images/new/deeper/pic.svg", "edited there")
    (site / "images/new").rename(site / "images/moved")
    preview.shows("/images/moved/deeper/pic.svg", "edited there")
    (site / "images/moved/deeper/pic.svg").write_text("<svg>after the move</svg>")
    preview.shows("/images/moved/deeper/pic.svg", "after the move")

    (site / "index.md").write_text(post("/", "a root file"))
    preview.shows("/", "a root file")


def test_only_a_save_starts_a_build(preview: Preview):
    """A build hard-links the site's own files, drops the links, and has git
    read the files again for the banner. None of that is a save: if it counted,
    every build would start the next. Nor is a file no build reads."""
    site = preview.site
    for n in range(4):
        write(site / "_d/.one.md.swp", f"an editor's swap file {n}")
        write(site / f"_site/{n}.html", "another build's output")
        write(site / f"node_modules/x/{n}.js", "a dependency")
        preview.rename_over(site / "_d/one.md", post("/one", f"save {n}"))
        preview.shows("/one", f"save {n}")
    preview.until("4 rebuilds", lambda: len(preview.rebuilds()) >= 4)

    assert preview.rebuilds() == ["one.md"] * 4


def test_server_goes_when_the_loop_is_killed(preview: Preview):
    preview.loop.send_signal(signal.SIGKILL)
    preview.until("the server is gone", lambda: preview.get("/one") is None)


def test_ten_browsers_at_once_are_all_answered(preview: Preview):
    """The end-to-end tests open ten browsers together, six connections each.
    A server too busy to accept one yet has to keep it waiting: a refused one is
    a page without its script, or a picture that never comes."""
    os.killpg(preview.loop.pid, signal.SIGSTOP)
    address = ("127.0.0.1", preview.port)
    waiting = [socket.create_connection(address, timeout=5) for _ in range(60)]
    os.killpg(preview.loop.pid, signal.SIGCONT)

    answers = []
    for browser in waiting:
        with browser:
            browser.settimeout(WAIT)
            browser.sendall(b"GET /one HTTP/1.0\r\n\r\n")
            answers.append(browser.recv(12))
    assert answers == [b"HTTP/1.0 200"] * 60


def test_a_pull_request_opened_later_shows_without_a_save(tmp_path: Path, python: str):
    """A preview is often up before its pull request. The number has to reach the
    page by itself: nobody edits a post that is waiting to be read."""
    site = small_site(tmp_path)
    write(site / "_d/one.md", post("/one", "PR {{ site.data.git.pr_number }}."))
    opened, gh = tmp_path / "opened", tmp_path / "bin/gh"
    write(gh, f"#!/bin/sh\nwhile [ ! -e '{opened}' ]; do sleep 0.1; done\necho 1297\n")
    gh.chmod(0o755)
    p = Preview(
        tmp_path, python, PR_NUMBER="", PATH=f"{gh.parent}:{os.environ['PATH']}"
    )
    try:
        p.shows("/one", "PR .")
        opened.touch()
        p.shows("/one", "PR 1297.")
        p.until("its rebuild", lambda: p.rebuilds() == ["pull request 1297"])
    finally:
        stop(p)
