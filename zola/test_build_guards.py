"""Tests for what the build refuses to publish and what it lists: hidden and
future posts, broken front matter, one address claimed twice, sitemap.xml and
feed.xml. Each test runs the real build.py on a small site.

Run: uv run --with pytest pytest zola/test_build_guards.py
"""

import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent
ZOLA = shutil.which("zola") or str(Path.home() / ".local/bin/zola")


def write(site: Path, rel: str, text: str) -> None:
    p = site / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text)


def page(site: Path, rel: str, front: str = "", body: str = "text") -> None:
    write(site, rel, f"---\ntitle: T\n{front}\n---\n\n{body}\n")


def git(site: Path, *args: str, date: str = "2026-01-01T00:00:00Z") -> None:
    env = {**os.environ, "GIT_AUTHOR_DATE": date, "GIT_COMMITTER_DATE": date}
    who = ["-c", "user.email=t@t", "-c", "user.name=t"]
    subprocess.run(
        ["git", "-C", str(site), *who, *args], check=True, env=env, capture_output=True
    )


@pytest.fixture
def site(tmp_path: Path) -> Path:
    s = tmp_path / "site"
    s.mkdir()
    for d in ("_d", "_posts", "_td", "_ig66", "_test", "_data", "_includes"):
        (s / d).mkdir()
    write(s, "_config.yml", "url: https://idvork.in\n")
    write(s, "_data/search_pins.yml", "[]\n")
    write(s, "_layouts/post.html", "{{ content }}")
    for f in ("feed.xml", "sitemap.xml"):
        shutil.copy(HERE.parent / f, s / f)
    page(s, "index.md")
    page(s, "_d/one.md", "permalink: /one")
    git(s, "init", "-q")
    return s


def build(
    site: Path, strict: bool = True, config: str = "_config.yml"
) -> tuple[int, str, Path]:
    out = site.parent / "out"
    env = {
        **os.environ,
        "SRC": str(site),
        "WORK": str(site.parent / "work"),
        "OUT": str(out),
        "ZOLA": ZOLA,
        "TZ": "UTC",
        "STRICT": "1" if strict else "",
        "JEKYLL_CONFIG": config,
    }
    Path(env["WORK"]).mkdir(exist_ok=True)
    r = subprocess.run(
        [str(HERE / "build.py")], env=env, capture_output=True, text=True
    )
    return r.returncode, r.stderr, out


def test_hidden_and_future_posts_stay_out(site: Path) -> None:
    page(site, "_d/hidden.md", "permalink: /hidden\npublished: false")
    page(site, "_posts/2999-01-01-later.md", "permalink: /later")
    page(site, "secret.md", "permalink: /secret\npublished: false")
    code, err, out = build(site)
    assert code == 0, err
    assert (out / "one.html").exists()
    for name in ("hidden", "later", "secret"):
        assert not (out / f"{name}.html").exists()
        assert f"/{name}<" not in (out / "sitemap.xml").read_text()
        assert name in err  # the build says what it left out


@pytest.mark.parametrize(
    "text",
    [
        "---\ntitle: T\npermalink: /typo\n--\n\nbody\n",  # closing fence
        "--\ntitle: T\npermalink: /typo\n---\n\nbody\n",  # opening fence
        "---\ntitle: a: b\npermalink: /typo\n---\n\nbody\n",  # not YAML
        "---\njust words\n---\n\nbody\n",  # YAML, but no fields
    ],
)
def test_broken_front_matter_fails_and_names_the_file(site: Path, text: str) -> None:
    write(site, "_d/typo.md", text)
    code, err, _ = build(site, strict=False)
    assert code != 0
    assert "_d/typo.md" in err


@pytest.mark.parametrize(
    "front",
    ["permalink: /one", "permalink: /two\nredirect_from: /one"],
)
def test_one_address_claimed_twice_fails_strict(site: Path, front: str) -> None:
    page(site, "_d/two.md", front)
    code, err, _ = build(site)
    assert code != 0
    assert "/one" in err and "_d/one.md" in err and "_d/two.md" in err
    # The preview's "Diff vs main" builds old commits, so it only warns there.
    code, err, _ = build(site, strict=False)
    assert code == 0 and "/one" in err


def test_two_posts_claiming_one_old_address_fail_strict(site: Path) -> None:
    page(site, "_d/two.md", "permalink: /two\nredirect_from: /old")
    page(site, "_d/three.md", "permalink: /three\nredirect_from: [/old/]")
    code, err, _ = build(site)
    assert code != 0 and "/old" in err


def test_an_old_address_a_plain_html_file_owns_fails_strict(site: Path) -> None:
    write(site, "cv.html", '<meta http-equiv="refresh" content="0; url=/r.pdf" />')
    page(site, "_d/two.md", "permalink: /two\nredirect_from: /cv")
    code, err, _ = build(site)
    assert code != 0 and "/cv" in err and "cv.html" in err


def test_a_page_may_repeat_its_own_address(site: Path) -> None:
    page(site, "_d/two.md", "permalink: /two\nredirect_from: [/two, /old, /old/]")
    code, err, _ = build(site)
    assert code == 0, err


def test_scratch_folders_stay_out_of_just_build(site: Path) -> None:
    """AGENTS.md has every agent clone chop-conventions into repo_tmp/ and keep
    copies of posts in tmp/. Under the configs `just build` uses, the clone's
    agent files and a copied permalink each stopped the build."""
    for name in ("_config.yml", "_config_ci.yml"):
        shutil.copy(HERE.parent / name, site / name)
    clone = "repo_tmp/chop-conventions"
    write(
        site,
        f"{clone}/claude-agents/pr-feedback-resolver.md",
        "---\nname: pr-feedback-resolver\ndescription: Use this agent when you "
        "need to systematically address PR feedback. Examples: <example>Context: "
        "User has received feedback.</example>\nmodel: sonnet\n---\n\nbody\n",
    )
    write(site, f"{clone}/dev-inner-loop/a_readme_first.md", "Instructions\n")
    (site / "tmp").mkdir()
    shutil.copy(site / "_d/one.md", site / "tmp/one-backup.md")
    write(site, "tmp/plan.md", "Plan\n")
    code, err, out = build(site, config="_config.yml,_config_ci.yml")
    assert code == 0, err
    assert (out / "one.html").exists()
    assert not (out / "repo_tmp").exists()
    assert not (out / "tmp").exists()


def test_sitemap_lists_real_pages_only(site: Path) -> None:
    page(site, "about.md", "permalink: /about\nredirect_from: /old-about")
    page(site, "404.md", "sitemap: false")
    page(site, "_td/two.md", "permalink: /two")
    page(site, "_posts/2020-01-01-three.md")
    page(site, "_d/moved.md", "permalink: /moved\nredirect_to: /one")
    page(site, "_d/notes.md", "search_exclude: true")
    page(site, "_ig66/1.md")  # the family journal is kept out of search
    code, err, out = build(site)
    assert code == 0, err
    locs = re.findall(r"<loc>(.*?)</loc>", (out / "sitemap.xml").read_text())
    want = {"/", "/about", "/one", "/two", "/three"}
    assert sorted(locs) == sorted("https://idvork.in" + u for u in want)


def test_feed_is_titled_short_and_keeps_dates(site: Path) -> None:
    git(site, "add", ".")
    git(site, "commit", "-qm", "one", date="2026-02-03T00:00:00Z")
    git(site, "mv", "_d/one.md", "_d/uno.md")
    git(site, "commit", "-qm", "rename", date="2026-05-05T00:00:00Z")
    for i in range(1, 26):
        page(site, f"_posts/2020-01-{i:02}-p{i}.md")
    page(site, "_d/untracked.md", "permalink: /untracked")
    code, err, out = build(site)
    assert code == 0, err
    feed = (out / "feed.xml").read_text()
    assert "<title>Igor's Blog</title>" in feed.split("<item>")[0]
    items = re.findall(r"<pubDate>(.*?)</pubDate>\s*<link>(.*?)</link>", feed)
    assert len(items) == 20
    # Undated: the day the file was first committed, a rename included.
    assert items[0] == ("Tue, 03 Feb 2026 00:00:00 +0000", "https://idvork.in/one")
    assert items[1] == ("Sat, 25 Jan 2020 00:00:00 +0000", "https://idvork.in/p25")
    assert "untracked" not in feed  # no date to give it yet
