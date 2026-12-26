"""check_internal_links.py must fail when it could not check, and when it found
a broken link.

Run: uv run --with pytest --with requests --with beautifulsoup4 --with cyclopts \
     --with rich pytest scripts/test_check_internal_links.py
"""

import http.server
import sys
import threading
from collections.abc import Iterator
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))
import check_internal_links as checker  # noqa: E402

PAGES = {"/all/": '<a href="/one">1</a>', "/one": '<a href="/two">2</a>'}


class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        body = PAGES.get(self.path)
        self.send_response(200 if body else 404)
        self.end_headers()
        self.wfile.write((body or "").encode())

    def log_message(self, format: str, *args: object) -> None:
        pass


@pytest.fixture
def server() -> Iterator[str]:
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"127.0.0.1:{s.server_port}"
    s.shutdown()


def fake_lychee(monkeypatch: pytest.MonkeyPatch, tmp_path: Path, body: str) -> None:
    exe = tmp_path / "lychee"
    exe.write_text(f"#!/bin/sh\n{body}\n")
    exe.chmod(0o755)
    monkeypatch.setenv("PATH", f"{tmp_path}:/usr/bin:/bin")


@pytest.mark.parametrize("as_json", [False, True])
def test_server_down_is_not_a_pass(as_json: bool) -> None:
    assert checker.main(server="127.0.0.1:1", json_output=as_json) == 2


def test_missing_lychee_is_not_a_pass(
    server: str, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setenv("PATH", str(tmp_path))
    assert checker.main(server=server) == 2


@pytest.mark.parametrize("as_json", [False, True])
@pytest.mark.parametrize(
    ("lychee", "code"),
    [
        ("exit 0", 0),
        ("echo '* [404] <http://x/two> (at 1:1) | Not Found'; exit 2", 1),
        ("echo '* [TIMEOUT] <http://x/two> | Timeout'; exit 2", 1),
        ("echo 'a line this script cannot read'; exit 2", 1),
        ("echo 'bad option' >&2; exit 1", 2),
    ],
)
def test_exit_code_follows_lychee(
    server: str,
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    lychee: str,
    code: int,
    as_json: bool,
) -> None:
    fake_lychee(monkeypatch, tmp_path, lychee)
    assert checker.main(server=server, json_output=as_json) == code


def test_a_page_that_does_not_load_fails(
    server: str, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    fake_lychee(monkeypatch, tmp_path, "exit 0")
    monkeypatch.setitem(PAGES, "/all/", '<a href="/one">1</a><a href="/gone">g</a>')
    assert checker.main(server=server) == 1
