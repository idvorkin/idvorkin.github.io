"""The preview's "Diff vs main": which pages this branch changes, and main's
copy of the site for src/rich-diff.ts to diff against.

Ports what _plugins/git_data_generator.rb did for `jekyll serve`:

* changed(): the merge-base with the canonical main (upstream/main in a fork
  checkout, else origin/main) and [file, permalink] for every post the branch
  changes, committed or not. The permalinks go into git.json as
  changed_pages, which the dev banner lists and shows "Diff vs main" for.
* BaseSite: the merge-base's tree built with this toolchain into its own
  directory, which serve.py serves at /_diff-base/<path>. That is the same
  contract field-map's preview.py serves, so one rich-diff.js renders both.
  A page absent on main 404s there, which rich-diff shows as "new page".
* pr_number(): the branch's open PR, for the banner's PR link.

Preview-only: watch.py calls this; a cold build.sh (Pages, `just build`)
writes changed_pages [] and has no /_diff-base, so production never has them.

Unlike Jekyll, which rendered main's source through the branch's layouts,
the base is main's source through main's layouts and includes: the diff
shows an include change too, the way main would render it.
"""

import os
import re
import shutil
import subprocess
import threading
from pathlib import Path

CANONICAL = "idvorkin/idvorkin.github.io"
TREES = ("_d", "_posts", "_td")
NO_DIFF = {"unknown", "main", "master", "HEAD"}
# Quoted or not, with or without the leading slash: convert.py takes them all.
PERMALINK = re.compile(r"""^permalink:\s*["']?/?([^\s"'#]+)""", re.M)


def git(src: Path, *args: str) -> str:
    r = subprocess.run(["git", "-C", str(src), *args], capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else ""


def merge_base(src: Path) -> str | None:
    for ref in ("upstream/main", "origin/main"):
        sha = git(src, "merge-base", "HEAD", ref).strip()
        if sha:
            return sha
    return None


def permalink(path: Path) -> str | None:
    """The permalink in the first 40 lines' front matter, as Jekyll's plugin read it."""
    try:
        with path.open(errors="replace") as f:
            head = "".join(line for _, line in zip(range(40), f))
    except OSError:
        return None
    m = PERMALINK.search(head)
    return f"/{m.group(1)}" if m else None


def changed(src: Path, branch: str) -> tuple[str | None, list[tuple[str, str]]]:
    """(merge-base sha, sorted [(file, permalink)]) for the posts this branch
    changes: committed since the merge-base, modified, or untracked. A deleted
    file has no page, so it is left out. On main (or detached) there is nothing."""
    if branch in NO_DIFF:
        return None, []
    base = merge_base(src)
    files = (
        git(src, "diff", "--name-only", base, "--", *TREES).splitlines() if base else []
    )
    files += git(
        src, "ls-files", "-m", "-o", "--exclude-standard", "--", *TREES
    ).splitlines()
    out = []
    for f in sorted(set(files)):
        p = src / f
        link = permalink(p) if p.is_file() else None
        if link:
            out.append((f, link))
    return base, out


def pr_number(src: Path, branch: str) -> int | None:
    """The open PR on the canonical repo whose head is this branch (a fork
    branch too), via gh. None when there is none, or gh is missing or offline."""
    if branch in NO_DIFF:
        return None
    try:
        r = subprocess.run(
            [
                "gh",
                "pr",
                "list",
                "-R",
                CANONICAL,
                "--head",
                branch,
                "--state",
                "open",
                "--json",
                "number",
                "--jq",
                ".[0].number",
            ],
            cwd=src,
            capture_output=True,
            text=True,
            timeout=20,
        )
    except (OSError, subprocess.TimeoutExpired):
        return None
    n = r.stdout.strip()
    return int(n) if r.returncode == 0 and n.isdigit() else None


class BaseSite:
    """main's copy of the site, built in the background and swapped in whole.

    root/current is a symlink to the newest finished build; serve.py serves
    /_diff-base/ from it, and answers 503 until the first one is done.
    build(sha) is cheap to call after every rebuild: it only builds when the
    merge-base moved (a rebase, or a merge of main), about 3 s, niced."""

    def __init__(self, root: Path, here: Path):
        self.root, self.here = root, here
        self.current = root / "current"
        self.wanted: str | None = None
        self.built: str | None = None
        self.lock = threading.Lock()
        self.busy = False
        # $WORK outlives a restart, maybe on another branch: never serve its
        # base. 503 until this process has built its own.
        self.current.unlink(missing_ok=True)

    def build(self, sha: str | None) -> None:
        with self.lock:
            self.wanted = sha
            if not sha or sha == self.built or self.busy:
                return
            self.busy = True
        threading.Thread(target=self._loop, daemon=True).start()

    def _loop(self) -> None:
        while True:
            with self.lock:
                sha = self.wanted
                if not sha or sha == self.built:
                    self.busy = False
                    return
            try:
                self._build(sha)
                print(f"diff base: main at {sha[:9]} built", flush=True)
            except (OSError, subprocess.CalledProcessError) as e:
                print(
                    f"diff base: building {sha[:9]} failed ({e}; see {self.root / 'build.log'})",
                    flush=True,
                )
            with self.lock:
                self.built = sha  # failed too: don't retry the same sha every save

    def _build(self, sha: str) -> None:
        src, out = self.root / "src", self.root / f"public-{sha[:12]}"
        self.root.mkdir(parents=True, exist_ok=True)
        for d in (src, out):
            shutil.rmtree(d, ignore_errors=True)
        src.mkdir()
        # An export, not a worktree: nothing registers in the repo, and the
        # build's hard links land in this copy, never in the live checkout.
        archive = subprocess.Popen(
            ["git", "-C", os.environ["SRC"], "archive", sha], stdout=subprocess.PIPE
        )
        subprocess.run(["tar", "-x", "-C", src], stdin=archive.stdout, check=True)
        archive.stdout.close()
        if archive.wait():
            raise subprocess.CalledProcessError(archive.returncode, "git archive")
        env = {
            **os.environ,
            "SRC": str(src),
            "WORK": str(self.root / "work"),
            "OUT": str(out),
            "BRANCH": "main",
            "PR_NUMBER": "",
            "PAGEFIND": "",
            "BACKLINKS": "",
        }
        with (self.root / "build.log").open("w") as log:
            subprocess.run(
                ["nice", "-n", "19", str(self.here / "build.sh")],
                env=env,
                check=True,
                stdout=log,
                stderr=subprocess.STDOUT,
            )
        tmp = self.root / "current.tmp"
        tmp.unlink(missing_ok=True)
        tmp.symlink_to(out.name)
        tmp.rename(self.current)
        for old in self.root.glob("public-*"):
            if old != out:
                shutil.rmtree(old, ignore_errors=True)
