#!/usr/bin/env -S uv run --script
# /// script
# dependencies = ["pyyaml", "python-liquid==3.0.0", "markdown-it-py", "typer", "rich"]
# ///
"""The preview loop: build, serve, rebuild on change, reload the browser.

usage: SRC=<checkout> WORK=<dir> OUT=<dir> BASE_URL=<url> ZOLA=<bin> watch.py <port>
       (preview.sh sets all of that up)

One long-lived process, so a rebuild pays no interpreter or Liquid start-up
and reuses every page whose inputs did not change (convert.Cache). It waits
on inotify (Linux) or kqueue (macOS), not a poll, and after each rebuild
rewrites $WORK/.built, which serve.py --reload asks for once a second so open
pages reload themselves.

Watched: the collections, _includes, _layouts, _data, assets and images
(recursively) and the checkout's root files, the same set the old polling
loop read. Not the root's directories: a main checkout holds .worktrees and
node_modules.
"""

import ctypes
import os
import resource
import select
import shutil
import signal
import struct
import subprocess
import sys
import threading
import time
from collections.abc import Callable
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build  # noqa: E402  (reads SRC/WORK/OUT/BASE_URL at import)
import convert  # noqa: E402
import diff_base  # noqa: E402

TREES = "_d _td _posts _ig66 _test _includes _layouts _data assets images".split()
IN_MODIFY, IN_ATTRIB, IN_CLOSE_WRITE = 0x2, 0x4, 0x8
IN_MOVED_FROM, IN_MOVED_TO, IN_CREATE, IN_DELETE = 0x40, 0x80, 0x100, 0x200
IN_ISDIR, IN_Q_OVERFLOW = 0x40000000, 0x4000
MASK = IN_ATTRIB | IN_CLOSE_WRITE | IN_MOVED_FROM | IN_MOVED_TO | IN_CREATE | IN_DELETE
PR_SET_PDEATHSIG = 1
MAC = sys.platform == "darwin"
QUIET = 0.03  # s without events that ends a burst (an editor's save is several)


def unread(name: str, is_dir: bool, root: bool) -> bool:
    """Names no build reads: dot files and, among the checkout's root entries,
    directories and _zsite-style scratch."""
    if not name or name.startswith("."):
        return True
    return root and (is_dir or (name.startswith("_") and name != "_config.yml"))


class Watcher:
    """What Inotify and Kqueue share: self.fd turns readable on a change, and
    _read() returns the paths that changed, without those no build reads."""

    def __init__(self) -> None:
        self.woken, self._wake = os.pipe()

    def wake(self, why: str) -> None:
        """End wait() without a file change; `why` stands where the file's name would."""
        os.write(self._wake, why.encode())

    def wait(self) -> list[Path]:
        """Block until something changed, then gather the whole burst."""
        changed: list[Path] = []
        timeout = None
        while ready := select.select([self.fd, self.woken], [], [], timeout)[0]:
            if self.fd in ready:
                changed += self._read()
            if self.woken in ready:
                changed.append(Path(os.read(self.woken, 4096).decode()))
            timeout = QUIET
            if not changed:
                timeout = None  # only ignored names so far: keep waiting
        return changed


class Inotify(Watcher):
    """Linux: just enough of inotify(7) through libc, no dependency."""

    def __init__(self):
        super().__init__()
        self.libc = ctypes.CDLL(None, use_errno=True)
        self.fd = self.libc.inotify_init1(os.O_CLOEXEC)
        if self.fd < 0:
            raise OSError(ctypes.get_errno(), "inotify_init1")
        self.dirs: dict[int, tuple[Path, bool]] = {}  # wd -> (dir, is_root)

    def add(self, d: Path, root: bool = False) -> None:
        wd = self.libc.inotify_add_watch(self.fd, str(d).encode(), MASK)
        if wd < 0:
            raise OSError(ctypes.get_errno(), f"inotify_add_watch {d}")
        self.dirs[wd] = (d, root)

    def add_tree(self, d: Path) -> None:
        for p, _, _ in os.walk(d):
            self.add(Path(p))

    def _read(self) -> list[Path]:
        buf, out, i = os.read(self.fd, 1 << 16), [], 0
        while i < len(buf):
            wd, mask, _, n = struct.unpack_from("iIII", buf, i)
            name = buf[i + 16 : i + 16 + n].rstrip(b"\0").decode(errors="replace")
            i += 16 + n
            if mask & IN_Q_OVERFLOW:
                out.append(build.SRC)  # lost events: rebuild anyway
                continue
            if wd not in self.dirs:
                continue
            d, root = self.dirs[wd]
            if unread(name, bool(mask & IN_ISDIR), root):
                continue
            if mask & IN_ISDIR and mask & (IN_CREATE | IN_MOVED_TO):
                self.add_tree(d / name)
            out.append(d / name)
        return out


class Kqueue(Watcher):
    """macOS: the standard library's kqueue. It watches open files, not names,
    so this holds every watched file open (about 1,000). A directory's note
    says only that some name in it came, went or was replaced; listing it again
    tells which."""

    def __init__(self):
        super().__init__()
        # A Mac shell allows 256 open files by default.
        soft, hard = resource.getrlimit(resource.RLIMIT_NOFILE)
        if soft < 10240:
            resource.setrlimit(resource.RLIMIT_NOFILE, (min(10240, hard), hard))
        self.fd = select.kqueue()
        self.files: dict[int, Path] = {}
        # fd -> (dir, is_root, its entries: name -> (inode, fd))
        self.dirs: dict[int, tuple[Path, bool, dict[str, tuple[int, int]]]] = {}

    def add(self, d: Path, root: bool = False) -> int:
        fd = self._open(d)
        self.dirs[fd] = (d, root, {})
        self._list(fd)
        return fd

    add_tree = add  # listing a directory adds the ones in it

    def _open(self, p: Path) -> int:
        fd = os.open(p, os.O_EVTONLY | os.O_SYMLINK)
        # A file's bytes only, or every build would start the next: making and
        # dropping stage_static.py's hard link raises NOTE_LINK and NOTE_DELETE
        # on the source file, and git, which then has to read it again for the
        # banner, maps it into memory if it is over 32 KB: NOTE_ATTRIB.
        notes = select.KQ_NOTE_WRITE | select.KQ_NOTE_EXTEND
        flags = select.KQ_EV_ADD | select.KQ_EV_CLEAR
        self.fd.control([select.kevent(fd, select.KQ_FILTER_VNODE, flags, notes)], 0)
        return fd

    def _close(self, fd: int) -> None:
        os.close(fd)  # which also ends its watch
        self.files.pop(fd, None)
        for _, child in self.dirs.pop(fd, (None, None, {}))[2].values():
            self._close(child)

    def _list(self, fd: int) -> list[Path]:
        """Match the watches to what the directory holds now; return the
        entries that came, went or are another file under the same name."""
        d, root, had = self.dirs[fd]
        now = {}
        try:
            with os.scandir(d) as entries:
                for e in entries:
                    is_dir = e.is_dir(follow_symlinks=False)
                    if not unread(e.name, is_dir, root):
                        now[e.name] = (e.inode(), is_dir)
        except (FileNotFoundError, NotADirectoryError):
            pass  # the directory itself is gone; its parent's note drops it
        changed = []
        for name, (inode, child) in list(had.items()):
            if name not in now or now[name][0] != inode:
                self._close(child)
                del had[name]
                changed.append(d / name)
        for name, (inode, is_dir) in now.items():
            if name in had:
                continue
            p = d / name
            try:
                child = self.add(p) if is_dir else self._open(p)
            except FileNotFoundError:
                continue  # gone since the listing
            had[name] = (inode, child)
            if not is_dir:
                self.files[child] = p
            changed.append(p)
        return changed

    def _read(self) -> list[Path]:
        out = []
        for event in self.fd.control(None, 1024, 0):
            if event.ident in self.dirs:
                out += self._list(event.ident)
            elif event.ident in self.files:
                out.append(self.files[event.ident])
        return out


def publish(n: int) -> None:
    """After a build: back-links, the overlay, then the stamp serve.py polls."""
    subprocess.run(
        [HERE / "backlinks.sh"], check=True, env={**os.environ, "BACKLINKS": "cached"}
    )
    overlay = build.WORK / "overlay"
    if overlay.is_dir():
        shutil.copytree(overlay, build.OUT, dirs_exist_ok=True)
    stamp = build.WORK / ".built"
    tmp = stamp.with_name(".built.tmp")
    tmp.write_text(f"{n}:{time.time():.3f}")
    tmp.rename(stamp)


def search_index() -> None:
    """Pagefind over the first build, into the overlay so every rebuild keeps
    it (zola build --force empties OUT). Built once per start, like the old
    `just build-search`; restart the preview to refresh it."""
    dest = build.WORK / "overlay" / "pagefind"
    shutil.rmtree(dest, ignore_errors=True)
    log = build.WORK / "pagefind.log"
    with log.open("w") as f:
        r = subprocess.run(
            [
                "npx",
                "--yes",
                "pagefind@1.5.2",
                "--site",
                build.OUT,
                "--output-path",
                dest,
            ],
            cwd=build.SRC,
            stdout=f,
            stderr=subprocess.STDOUT,
        )
    if r.returncode:
        print(f"pagefind failed (see {log}); serving without search", flush=True)


class DevBanner:
    """The banner's changed pages and PR, and main's copy for its diff
    (diff_base.py). The changed pages are re-read before every build, so the
    first save of a post shows its "Diff vs main"; the PR is looked up off
    the rebuild path (a gh call costs about a rebuild), once a minute until
    one turns up, and then `found` is called so a build shows it at once."""

    def __init__(self, src: Path, found: Callable[[str], None]):
        self.src = src
        self.found = found
        self.branch = (
            os.environ.get("BRANCH")
            or diff_base.git(src, "rev-parse", "--abbrev-ref", "HEAD").strip()
            or "unknown"
        )
        self.pr = (
            int(os.environ["PR_NUMBER"])
            if os.environ.get("PR_NUMBER", "").isdigit()
            else None
        )
        self.base = diff_base.BaseSite(build.WORK / "diff-base", HERE)
        if self.pr is None and self.branch not in diff_base.NO_DIFF:
            threading.Thread(target=self._find_pr, daemon=True).start()

    def _find_pr(self) -> None:
        # ponytail: polls until a PR appears, then stops; a PR closed or
        # replaced mid-preview keeps the old number until a restart.
        while self.pr is None:
            self.pr = diff_base.pr_number(self.src, self.branch)
            if self.pr is None:
                time.sleep(60)
        self.found(f"pull request {self.pr}")

    def build(self, cache: convert.Cache) -> dict:
        sha, pages = diff_base.changed(self.src, self.branch)
        times = build.build(
            cache, changed_pages=[p for _, p in pages], pr_number=self.pr
        )
        self.base.build(sha)
        return times


def die_with_parent() -> None:
    ctypes.CDLL(None).prctl(PR_SET_PDEATHSIG, signal.SIGTERM)


def main() -> None:
    port = sys.argv[1]
    src = build.SRC
    notify = Kqueue() if MAC else Inotify()
    banner = DevBanner(src, notify.wake)
    notify.add(src, root=True)
    for t in TREES:
        if (src / t).is_dir():
            notify.add_tree(src / t)
    cache = convert.Cache()
    t0 = time.monotonic()
    banner.build(cache)
    if os.environ.get("PAGEFIND"):
        search_index()
    publish(0)
    print(f"built in {time.monotonic() - t0:.1f} s", flush=True)
    server = subprocess.Popen(
        [
            sys.executable,
            HERE / "serve.py",
            build.OUT,
            port,
            "--reload",
            build.WORK / ".built",
            "--diff-base",
            banner.base.current,
            # The server dies with this process, however it dies.
            *(["--parent", str(os.getpid())] if MAC else []),
        ],
        preexec_fn=None if MAC else die_with_parent,
    )

    def stop(*_):
        server.terminate()
        os._exit(0)  # not sys.exit: the build loop catches SystemExit

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    print(
        f"preview: {build.BASE_URL}  (pid {os.getpid()}, server {server.pid}, source {src})",
        flush=True,
    )
    n = 0
    try:
        while True:
            changed = notify.wait()
            t0 = time.monotonic()
            n += 1
            try:
                times = banner.build(cache)
                publish(n)
            except (Exception, SystemExit) as e:  # noqa: BLE001 — keep serving the last good build
                print(
                    f"build failed ({e}); still serving the last good build", flush=True
                )
                continue
            names = ", ".join(sorted({p.name for p in changed})[:3])
            print(
                f"rebuilt in {time.monotonic() - t0:.2f} s {times} after {names}",
                flush=True,
            )
    finally:
        server.terminate()


if __name__ == "__main__":
    main()
