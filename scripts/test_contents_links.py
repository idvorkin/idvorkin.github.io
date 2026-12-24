"""Tests for anchor_checker.py's same-page rule: a contents link must match an
id in the built page exactly, or the reader's click goes nowhere.

Run: uv run --with pytest --with typer --with rich pytest scripts/test_contents_links.py
"""

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from anchor_checker import AnchorChecker, CheckStats  # noqa: E402

BUILT = """<h2 id="ch-1--waking-up">Ch 1 – Waking Up</h2>
<a name="decade-10"></a>
<!-- <h2 id="hidden">Hidden</h2> -->"""


def dead_links(site: Path, link: str) -> list[str]:
    (site / "_site").mkdir()
    (site / "_site/one.html").write_text(BUILT)
    index = {"url_info": {"/one": {"markdown_path": "_d/one.md"}}}
    (site / "_site/back-links.json").write_text(json.dumps(index))
    (site / "_d").mkdir()
    md = Path("_d/one.md")
    (site / md).write_text(
        f"---\npermalink: /one\n---\n\n- [Ch 1]({link})\n\n## Ch 1 – Waking Up\n\n"
        "<!--\n## Hidden\n-->\n"
    )
    stats = CheckStats()
    AnchorChecker(site / "_site", site / "_site/back-links.json").check_file(md, stats)
    return [b.link for b in stats.broken_links]


@pytest.mark.parametrize("link", ["#ch-1--waking-up", "#decade-10"])
def test_a_link_to_a_section_passes(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, link: str
) -> None:
    monkeypatch.chdir(tmp_path)
    assert dead_links(tmp_path, link) == []


@pytest.mark.parametrize(
    "link",
    [
        "#ch-1----waking-up",  # nearly right is still dead
        "#gone",
        "#hidden",  # its section is commented out
    ],
)
def test_a_link_to_no_section_fails(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, link: str
) -> None:
    monkeypatch.chdir(tmp_path)
    assert dead_links(tmp_path, link) == [link]
