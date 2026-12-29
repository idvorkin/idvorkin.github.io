#!/usr/bin/env python3
"""Static server for the Zola preview, behaving like GitHub Pages where it
matters: /x 301s to /x/ (http.server does this already), and a miss serves
/404.html with status 404.

usage: serve.py <dir> <port> [--reload <stamp file>] [--diff-base <dir>]
                [--parent <pid>]
       (binds $SERVE_HOST, default 127.0.0.1; `just serve` sets 0.0.0.0 on
       the dev VM so the tailnet reaches it, as `jekyll serve` did)

Also serves /x from x.html, as Pages does, so it can serve a Jekyll _site
for side-by-side screenshots too.

--reload (previews only): every HTML response gets a small script that asks
/__reload for the stamp file's text once a second (watch.py rewrites it after
each rebuild) and reloads the page when it changes. A short poll, not a long
one: a held request per tab would eat HTTP/1.1's six connections per host
and keep Playwright's networkidle from ever settling. It is added
as the page is served, so the files on disk stay the build's own and the
verify gate sees no difference.

--diff-base (previews only): serve that directory, main's copy of the site
(diff_base.py), at /_diff-base/<path> for the banner's "Diff vs main". Until
it exists (the first base build is still running) those requests get 503,
not 404, so rich-diff does not call every page new.

--parent (macOS previews only): exit when that process does. Linux previews
get this from the kernel (watch.py's die_with_parent).
"""

import functools
import http.server
import io
import os
import select
import sys
import threading
from pathlib import Path

root, port = Path(sys.argv[1]).resolve(), int(sys.argv[2])
opts = dict(zip(sys.argv[3::2], sys.argv[4::2]))
stamp = Path(opts["--reload"]) if "--reload" in opts else None
diff_base = Path(opts["--diff-base"]) if "--diff-base" in opts else None
DIFF = "/_diff-base"


def under_diff(path: str) -> bool:
    path = path.split("?")[0]
    return diff_base is not None and (path == DIFF or path.startswith(DIFF + "/"))


RELOAD = b"""<script>(() => {
  let seen = null;
  setInterval(async () => {
    try {
      const now = await (await fetch("/__reload", { cache: "no-store" })).text();
      if (seen !== null && now !== seen) location.reload();
      seen = now;
    } catch (e) {}
  }, 1000);
})();</script>"""


def build_id() -> str:
    try:
        return stamp.read_text()
    except OSError:
        return ""


def secure_page(host: str) -> str:
    """The https front (preview.sh's TS_PORT) for a page opened on this port's
    plain address, else "". A browser gives a plain http page no microphone,
    so it would have no Talk button."""
    base = os.environ.get("BASE_URL", "")
    name, _, at = host.rpartition(":")
    local = name in ("", "localhost", "127.0.0.1")
    return base if base.startswith("https://") and at == str(port) and not local else ""


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if under_diff(path):
            # Same rules, other root: resolve under root, then re-root.
            rel = Path(super().translate_path(path[len(DIFF) :] or "/"))
            p = str(diff_base.resolve() / rel.relative_to(root))
        else:
            p = super().translate_path(path)
        # Pages serves /x from x.html for any file (static pages too).
        if not Path(p).exists() and Path(p + ".html").exists():
            return p + ".html"
        return p

    def do_GET(self):
        front = secure_page(self.headers.get("Host", ""))
        if front and not self.path.startswith("/__reload"):
            self.send_response(302)
            self.send_header("Location", front + "/" + self.path.lstrip("/"))
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if under_diff(self.path) and not diff_base.exists():
            body = b"main's copy is still building; try again in a few seconds\n"
            self.send_response(503)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Retry-After", "5")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if stamp and self.path.startswith("/__reload"):
            body = build_id().encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def send_head(self):
        if not stamp:
            return super().send_head()
        p = Path(self.translate_path(self.path))
        if p.is_dir() and self.path.split("?")[0].endswith("/"):
            p = p / "index.html"
        if p.suffix != ".html" or not p.is_file():
            return super().send_head()  # directory redirects, assets, misses
        body = self.with_reload(p.read_bytes())
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        return io.BytesIO(body)

    def send_error(self, code, message=None, explain=None):
        page = root / "404.html"
        if code == 404 and page.exists():
            body = self.with_reload(page.read_bytes())
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
            return
        super().send_error(code, message, explain)

    def with_reload(self, html: bytes) -> bytes:
        if not stamp:
            return html
        i = html.lower().rfind(b"</body>")
        return html + RELOAD if i < 0 else html[:i] + RELOAD + html[i:]

    def log_message(self, *args):
        pass


class Server(http.server.ThreadingHTTPServer):
    # Connections waiting to be accepted. The end-to-end tests open sixty at once
    # (ten browsers, six each); at Python's 5 the system resets the rest.
    request_queue_size = 128

    def handle_error(self, request, client_address):
        # A browser or test that navigates away mid-response drops the socket;
        # that is not worth a traceback per request.
        if not isinstance(sys.exc_info()[1], ConnectionError):
            super().handle_error(request, client_address)


def exit_with(pid: int) -> None:
    """Block until process pid is gone (at once if it already is), then exit."""
    gone = select.kevent(
        pid, select.KQ_FILTER_PROC, select.KQ_EV_ADD, select.KQ_NOTE_EXIT
    )
    select.kqueue().control([gone], 1)
    os._exit(0)


if "--parent" in opts:
    threading.Thread(
        target=exit_with, args=(int(opts["--parent"]),), daemon=True
    ).start()
Server(
    (os.environ.get("SERVE_HOST", "127.0.0.1"), port),
    functools.partial(Handler, directory=str(root)),
).serve_forever()
