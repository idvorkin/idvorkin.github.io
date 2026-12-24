"""Tests for the link preview (Open Graph) tags in _includes/head.html.

Run: uv run --with pytest --with pyyaml --with python-liquid==3.0.0 \
  --with markdown-it-py pytest zola/test_share_card.py
"""

import sys
from html.parser import HTMLParser
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import jekyll_liquid  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
SITE = {"url": "https://idvork.in", "title": "Igor's Blog"}


class Metas(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.found: dict[str, dict[str, str | None]] = {}

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag == "meta" and values.get("property"):
            self.found[str(values["property"])] = values


def metas(**page: str) -> dict[str, dict[str, str | None]]:
    env = jekyll_liquid.make_env(REPO, SITE)
    data = {"site": SITE, "page": {"url": "/the-den", "title": "T", **page}}
    parser = Metas()
    parser.feed(jekyll_liquid.render(env, "{% include head.html %}", data))
    return parser.found


@pytest.mark.parametrize(
    "given, sent",
    [
        ("/images/den/den-001.webp", "https://idvork.in/images/den/den-001.webp"),
        ("https://example.com/a.webp", "https://example.com/a.webp"),
    ],
)
def test_picture_has_its_whole_address(given: str, sent: str) -> None:
    assert metas(imagefeature=given)["og:image"]["content"] == sent


def test_quotes_do_not_end_the_text_early() -> None:
    found = metas(title='Say "hi"', excerpt='<p>He said "go" &amp; left.</p>')
    assert found["og:title"]["content"] == 'Say "hi"'
    assert found["og:description"]["content"] == 'He said "go" & left.'
    assert set(found["og:description"]) == {"property", "content"}
