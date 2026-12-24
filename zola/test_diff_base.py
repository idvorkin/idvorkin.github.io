"""Tests for the preview's "Diff vs main": diff_base.changed() and serve.py's
/_diff-base/ route.

Run: uv run --with pytest pytest zola/test_diff_base.py
"""

import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import diff_base  # noqa: E402

HERE = Path(__file__).resolve().parent


def run(repo: Path, *args: str) -> None:
    subprocess.run(["git", "-C", str(repo), *args], check=True, capture_output=True)


def post(repo: Path, rel: str, link: str, body: str = "text") -> None:
    p = repo / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(f"---\ntitle: T\npermalink: {link}\n---\n{body}\n")


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    """main has two posts; upstream/main points at it; HEAD is a branch off it."""
    r = tmp_path / "blog"
    r.mkdir()
    run(r, "init", "-q", "-b", "main")
    run(r, "config", "user.email", "t@t")
    run(r, "config", "user.name", "t")
    post(r, "_d/keep.md", "/keep")
    post(r, "_d/edit.md", "/edit")
    post(r, "_d/gone.md", "/gone")
    run(r, "add", ".")
    run(r, "commit", "-qm", "main")
    run(r, "update-ref", "refs/remotes/upstream/main", "HEAD")
    run(r, "checkout", "-qb", "feature")
    return r


@pytest.mark.parametrize("written", ["/new", '"/new"', "'/new'", "new", "/new # why"])
def test_every_way_to_write_a_permalink(repo: Path, written: str):
    post(repo, "_d/new.md", written)
    assert diff_base.changed(repo, "feature")[1] == [("_d/new.md", "/new")]


def test_main_lists_nothing(repo: Path):
    post(repo, "_d/edit.md", "/edit", "changed")
    assert diff_base.changed(repo, "main") == (None, [])


def test_committed_uncommitted_untracked_and_deleted(repo: Path):
    post(repo, "_d/edit.md", "/edit", "committed")
    (repo / "_d/gone.md").unlink()
    run(repo, "commit", "-qam", "edit, delete")
    post(repo, "_posts/2026-01-01-wip.md", "/wip/", "first")
    run(repo, "add", "_posts")
    run(repo, "commit", "-qm", "wip")
    post(repo, "_posts/2026-01-01-wip.md", "/wip/", "edited again")  # modified
    post(repo, "_td/new.md", "/new")  # untracked
    (repo / "_d/notes.txt").write_text("no front matter")  # untracked, no permalink

    sha, pages = diff_base.changed(repo, "feature")

    main = subprocess.run(
        ["git", "-C", str(repo), "rev-parse", "upstream/main"],
        capture_output=True,
        text=True,
    ).stdout.strip()
    assert sha == main
    # Sorted by file; the deleted post has no page; keep.md never changed.
    assert pages == [
        ("_d/edit.md", "/edit"),
        ("_posts/2026-01-01-wip.md", "/wip/"),
        ("_td/new.md", "/new"),
    ]


def test_origin_main_when_no_upstream(repo: Path):
    run(repo, "update-ref", "refs/remotes/origin/main", "upstream/main")
    run(repo, "update-ref", "-d", "refs/remotes/upstream/main")
    post(repo, "_d/edit.md", "/edit", "changed")
    sha, pages = diff_base.changed(repo, "feature")
    assert sha and pages == [("_d/edit.md", "/edit")]


def test_no_main_ref_still_lists_working_changes(repo: Path):
    run(repo, "update-ref", "-d", "refs/remotes/upstream/main")
    post(repo, "_d/edit.md", "/edit", "changed")
    assert diff_base.changed(repo, "feature") == (None, [("_d/edit.md", "/edit")])


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def get(port: int, path: str) -> tuple[int, str]:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}{path}") as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def test_serve_diff_base_route(tmp_path: Path):
    site, base = tmp_path / "public", tmp_path / "diff-base"
    site.mkdir()
    (site / "edit.html").write_text("<p>branch</p>")
    (site / "404.html").write_text("missing")
    port = free_port()
    server = subprocess.Popen(
        [
            sys.executable,
            HERE / "serve.py",
            site,
            str(port),
            "--diff-base",
            base / "current",
        ]
    )
    try:
        for _ in range(50):
            try:
                socket.create_connection(("127.0.0.1", port), 0.1).close()
                break
            except OSError:
                time.sleep(0.1)
        # Base not built yet: 503, so rich-diff does not call the page new.
        assert get(port, "/_diff-base/edit")[0] == 503

        (base / "public-x").mkdir(parents=True)
        (base / "public-x" / "edit.html").write_text("<p>main</p>")
        (base / "current").symlink_to("public-x")

        assert get(port, "/_diff-base/edit") == (200, "<p>main</p>")
        assert get(port, "/edit") == (200, "<p>branch</p>")
        # A page main does not have: 404, which rich-diff shows as "new page".
        assert get(port, "/_diff-base/new")[0] == 404
    finally:
        server.terminate()
        server.wait()
