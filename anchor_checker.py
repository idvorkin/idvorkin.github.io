#!/usr/bin/env -S UV_CACHE_DIR=.uv-cache uv run
# /// script
# requires-python = ">=3.10"
# dependencies = [
#   "typer[all]",
#   "rich",
# ]
# ///
"""
Anchor Link Checker for Jekyll Blog

Detects three types of broken internal links:
1. Broken page links: /nonexistent-page
2. Broken anchor links: /existing-page#nonexistent-anchor
3. Links within a page, such as its table of contents, that go nowhere. These
   must match an id in the built page exactly, as the browser needs.

Usage:
    ./anchor_checker.py                    # Check all markdown files
    ./anchor_checker.py --verbose          # Show all links checked
    ./anchor_checker.py _d/specific.md     # Check specific file(s)
"""

import html
import json
import re
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Optional
from urllib.parse import unquote

import typer
from rich.console import Console
from rich.table import Table

app = typer.Typer(help="Check for broken anchor links in markdown files")
console = Console()

# Compile regex patterns once at module load
# Matches [text](/path#anchor) - internal link with anchor
INTERNAL_ANCHOR_LINK_RE = re.compile(r"\]\((/[^)#\s]+)#([^)\s]+)\)")
# Matches [text](#anchor) - same-page anchor
SAME_PAGE_ANCHOR_RE = re.compile(r"\]\(#([^)\s]+)\)")
# Matches [text](/path) - internal link without anchor (for page validation)
INTERNAL_LINK_RE = re.compile(r"\]\((/[^)#\s]+)\)")
# Fast regex to extract all id attributes from HTML
HTML_ID_RE = re.compile(r'id="([^"]+)"')
# What a browser can jump to, outside comments: an id, or <a name>
HTML_COMMENT_RE = re.compile(r"<!--.*?-->", re.S)
HTML_TARGET_RE = re.compile(r'(?:\sid=|<a\s[^>]*?\bname=)"([^"]+)"')
ENTITY_HEX_RE = re.compile(r"-?x[0-9a-f]{3,6}")
ENTITY_DECIMAL_IN_WORD_RE = re.compile(r"([a-z])([0-9]{4,5})([a-z])")
ENTITY_DECIMAL_SUFFIX_RE = re.compile(r"-[0-9]{4,5}$")
HEADING_RE = re.compile(r"^(#{1,6})\s+(.*)$")
PERMALINK_RE = re.compile(r"^permalink:\s*[\"']?(/[^\s\"']*)", re.M)
EXPLICIT_ID_RE = re.compile(r"\{#([^}]+)\}\s*$")


def slugify_heading(text: str) -> str:
    """Best-effort kramdown-style slug for markdown headings."""
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = text.replace("`", "").replace("*", "").replace("_", "")
    text = html.unescape(text).lower()
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


def normalize_anchor(anchor: str) -> str:
    """Normalize anchors to match kramdown/Jekyll id behavior for comparisons."""
    text = anchor.strip().lower()
    if text.startswith("#"):
        text = text[1:]
    text = html.unescape(text)
    text = ENTITY_HEX_RE.sub("", text)
    text = ENTITY_DECIMAL_IN_WORD_RE.sub(r"\1\3", text)
    text = ENTITY_DECIMAL_SUFFIX_RE.sub("", text)
    text = re.sub(r"-{2,}", "-", text)
    return text.strip("-")


@dataclass
class BrokenLink:
    source_file: str
    line_number: int
    link: str
    target_page: str
    anchor: Optional[str]
    error_type: str  # "page" or "anchor"

    def __str__(self) -> str:
        if self.anchor:
            return f"{self.source_file}:{self.line_number} -> {self.target_page}#{self.anchor}"
        return f"{self.source_file}:{self.line_number} -> {self.target_page}"


@dataclass
class CheckStats:
    files_checked: int = 0
    links_checked: int = 0
    broken_pages: int = 0
    broken_anchors: int = 0
    broken_links: list[BrokenLink] = field(default_factory=list)
    missing_html_files: set[str] = field(default_factory=set)


class AnchorChecker:
    def __init__(self, site_dir: Path, backlinks_path: Path):
        self.site_dir = site_dir
        self.backlinks_path = backlinks_path
        self._valid_urls: set[str] = set()
        self._redirects: dict[str, str] = {}
        self._missing_html: set[str] = set()  # Track pages with missing HTML
        self._url_to_md: dict[str, str] = {}
        self._load_backlinks()

    def _load_backlinks(self) -> None:
        """Load valid URLs and redirects from back-links.json."""
        if not self.backlinks_path.exists():
            console.print(
                f"[red]Error:[/] {self.backlinks_path} not found. Run 'just zola-build' first."
            )
            raise typer.Exit(1)

        with open(self.backlinks_path) as f:
            data = json.load(f)

        # Load redirects
        self._redirects = data.get("redirects", {})

        # Load valid URLs from url_info
        url_info = data.get("url_info", {})
        self._valid_urls = set(url_info.keys())
        self._url_to_md = {
            url: info["markdown_path"]
            for url, info in url_info.items()
            if info.get("markdown_path")
        }

        # Also add redirect sources as "valid" (they resolve to real pages)
        self._valid_urls.update(self._redirects.keys())

    def is_valid_page(self, url: str) -> bool:
        """Check if a URL points to a valid page."""
        return url in self._valid_urls

    def resolve_redirect(self, url: str) -> str:
        """Resolve a URL through redirects to its final destination."""
        seen = set()
        while url in self._redirects and url not in seen:
            seen.add(url)
            url = self._redirects[url]
        return url

    @lru_cache(maxsize=512)
    def get_anchors_for_page(self, url: str) -> set[str]:
        """
        Get all valid anchor IDs for a page.
        Uses regex for speed instead of full DOM parsing.
        """
        # Resolve redirects first
        resolved_url = self.resolve_redirect(url)

        # Convert URL to HTML file path
        # /foo -> _site/foo.html
        # /d/bar -> _site/d/bar.html
        if resolved_url == "/":
            html_path = self.site_dir / "index.html"
        else:
            html_path = self.site_dir / f"{resolved_url.lstrip('/')}.html"

        if not html_path.exists():
            # Try index.html in directory
            dir_path = self.site_dir / resolved_url.lstrip("/") / "index.html"
            if dir_path.exists():
                html_path = dir_path
            else:
                self._missing_html.add(url)
                return set()

        anchors: set[str] = set()
        # Fast regex extraction of all id attributes
        try:
            content = html_path.read_text(encoding="utf-8")
            anchors.update(HTML_ID_RE.findall(content))
        except Exception:
            anchors = set()

        md_path = self._url_to_md.get(resolved_url)
        if md_path:
            anchors.update(self.get_anchors_for_markdown_headings(md_path))
        return anchors

    @lru_cache(maxsize=512)
    def get_normalized_anchors_for_page(self, url: str) -> set[str]:
        return {normalize_anchor(anchor) for anchor in self.get_anchors_for_page(url)}

    def same_page_targets(self, md_path: Path) -> set[str] | None:
        """Every #target the built page has, or None when the page is not built."""
        if md_path.is_absolute() and md_path.is_relative_to(Path.cwd()):
            md_path = md_path.relative_to(Path.cwd())
        url = next((u for u, md in self._url_to_md.items() if md == str(md_path)), None)
        if not url:
            m = PERMALINK_RE.search(md_path.read_text(encoding="utf-8"))
            url = m.group(1) if m else None
        page = self.site_dir / f"{(url or '').strip('/') or 'index'}.html"
        if not url or not page.exists():
            return None
        text = HTML_COMMENT_RE.sub("", page.read_text(encoding="utf-8"))
        return {html.unescape(t) for t in HTML_TARGET_RE.findall(text)}

    @lru_cache(maxsize=512)
    def get_anchors_for_markdown_headings(self, md_path_str: str) -> set[str]:
        md_path = Path(md_path_str)
        if not md_path.exists():
            return set()

        try:
            content = md_path.read_text(encoding="utf-8")
        except Exception:
            return set()

        anchors: set[str] = set()
        in_fenced_code = False
        in_toc_block = False
        after_toc_marker = False
        for line in content.splitlines():
            stripped = line.strip()
            if "vim-markdown-toc" in line:
                if (
                    "vim-markdown-toc-end" in line
                    or stripped == "<!-- vim-markdown-toc -->"
                ):
                    in_toc_block = False
                else:
                    in_toc_block = True
                continue
            if "<!-- TOC -->" in line:
                after_toc_marker = True
                continue
            if stripped.startswith("```") or stripped.startswith("~~~"):
                in_fenced_code = not in_fenced_code
                continue
            if in_fenced_code or in_toc_block:
                continue
            if after_toc_marker:
                if line.startswith("    ") or line.startswith("\t") or stripped == "":
                    continue
                after_toc_marker = False

            match = HEADING_RE.match(line)
            if not match:
                continue
            heading_text = match.group(2).strip()
            explicit_id_match = EXPLICIT_ID_RE.search(heading_text)
            if explicit_id_match:
                anchors.add(explicit_id_match.group(1))
                heading_text = heading_text[: explicit_id_match.start()].strip()

            slug = slugify_heading(heading_text)
            if slug:
                anchors.add(slug)

        return anchors

    def check_file(
        self, md_path: Path, stats: CheckStats, verbose: bool = False
    ) -> None:
        """Check a single markdown file for broken links."""
        try:
            content = md_path.read_text(encoding="utf-8")
        except Exception as e:
            console.print(f"[yellow]Warning:[/] Could not read {md_path}: {e}")
            return

        lines = content.splitlines()
        stats.files_checked += 1
        in_fenced_code = False
        targets = self.same_page_targets(md_path)

        for line_num, line in enumerate(lines, start=1):
            stripped = line.strip()
            if stripped.startswith("```") or stripped.startswith("~~~"):
                in_fenced_code = not in_fenced_code
                continue

            if in_fenced_code:
                continue

            # Check internal links with anchors: [text](/page#anchor)
            for match in INTERNAL_ANCHOR_LINK_RE.finditer(line):
                target_page = match.group(1)
                anchor = match.group(2)
                stats.links_checked += 1

                if verbose:
                    console.print(
                        f"  [dim]{md_path}:{line_num}[/] -> {target_page}#{anchor}"
                    )

                # First check if page exists
                if not self.is_valid_page(target_page):
                    stats.broken_pages += 1
                    stats.broken_links.append(
                        BrokenLink(
                            source_file=str(md_path),
                            line_number=line_num,
                            link=f"{target_page}#{anchor}",
                            target_page=target_page,
                            anchor=anchor,
                            error_type="page",
                        )
                    )
                    continue

                # Page exists, check anchor
                valid_anchors = self.get_anchors_for_page(target_page)
                if anchor not in valid_anchors:
                    normalized_anchors = self.get_normalized_anchors_for_page(
                        target_page
                    )
                    normalized_anchor = normalize_anchor(anchor)
                    if normalized_anchor in normalized_anchors:
                        continue
                    stats.broken_anchors += 1
                    stats.broken_links.append(
                        BrokenLink(
                            source_file=str(md_path),
                            line_number=line_num,
                            link=f"{target_page}#{anchor}",
                            target_page=target_page,
                            anchor=anchor,
                            error_type="anchor",
                        )
                    )

            # Check same-page anchors: [text](#anchor)
            for match in SAME_PAGE_ANCHOR_RE.finditer(line):
                anchor = match.group(1)
                stats.links_checked += 1

                if verbose:
                    console.print(f"  [dim]{md_path}:{line_num}[/] -> #{anchor}")

                # Exact, unlike the check above: a near miss leaves the reader
                # where they are.
                if targets is not None and unquote(anchor) not in targets:
                    stats.broken_anchors += 1
                    stats.broken_links.append(
                        BrokenLink(
                            source_file=str(md_path),
                            line_number=line_num,
                            link=f"#{anchor}",
                            target_page="(same page)",
                            anchor=anchor,
                            error_type="anchor",
                        )
                    )


def find_markdown_files(base_dir: Path) -> list[Path]:
    """Find all markdown files in the blog content directories."""
    md_files = []
    # Main content directories
    for pattern in ["_d/*.md", "_posts/*.md", "_td/*.md"]:
        md_files.extend(base_dir.glob(pattern))
    return sorted(md_files)


@app.command()
def check(
    files: Optional[list[Path]] = typer.Argument(
        None,
        help="Specific markdown files to check (default: all in _d/, _posts/, _td/)",
    ),
    verbose: bool = typer.Option(
        False, "--verbose", "-v", help="Show all links being checked"
    ),
    simple: bool = typer.Option(
        False, "--simple", help="Simple output format (no table)"
    ),
    site_dir: Path = typer.Option(
        Path("_site"), "--site-dir", "-s", help="Path to the built _site directory"
    ),
    backlinks: Path = typer.Option(
        Path("_site/back-links.json"),
        "--backlinks",
        "-b",
        help="Path to back-links.json",
    ),
) -> None:
    """Check markdown files for broken anchor links."""
    base_dir = Path.cwd()

    # Validate _site exists
    if not site_dir.exists():
        console.print(
            f"[red]Error:[/] {site_dir} not found. Run 'just zola-build' first."
        )
        raise typer.Exit(1)

    checker = AnchorChecker(site_dir, backlinks)
    stats = CheckStats()

    # Determine which files to check
    if files:
        md_files = [f for f in files if f.exists()]
    else:
        md_files = find_markdown_files(base_dir)

    if not md_files:
        console.print("[yellow]No markdown files found to check.[/]")
        raise typer.Exit(0)

    console.print(f"Checking {len(md_files)} markdown files...")

    for md_path in md_files:
        checker.check_file(md_path, stats, verbose)

    # Print results
    console.print()

    if stats.broken_links:
        if simple:
            for bl in stats.broken_links:
                print(
                    f"{bl.error_type.upper()}\t{bl.source_file}:{bl.line_number}\t{bl.link}"
                )
        else:
            table = Table(title="Broken Links Found")
            table.add_column("Type", style="red")
            table.add_column("Source", style="cyan")
            table.add_column("Line", justify="right")
            table.add_column("Broken Link", style="yellow")

            for bl in stats.broken_links:
                table.add_row(
                    bl.error_type.upper(),
                    bl.source_file,
                    str(bl.line_number),
                    bl.link,
                )

            console.print(table)
        console.print()

    # Warn about stale _site (missing HTML files)
    if checker._missing_html:
        console.print(
            f"[yellow]Warning:[/] {len(checker._missing_html)} pages have no HTML in _site/ "
            "(run 'just zola-build' to update):"
        )
        for url in sorted(checker._missing_html)[:10]:
            console.print(f"  [dim]{url}[/]")
        if len(checker._missing_html) > 10:
            console.print(f"  [dim]...and {len(checker._missing_html) - 10} more[/]")
        console.print()

    # Summary
    console.print("[bold]Summary:[/]")
    console.print(f"  Files checked: {stats.files_checked}")
    console.print(f"  Links checked: {stats.links_checked}")

    if stats.broken_pages or stats.broken_anchors:
        console.print(f"  [red]Broken pages: {stats.broken_pages}[/]")
        console.print(f"  [red]Broken anchors: {stats.broken_anchors}[/]")
        console.print("  Just edited a heading? Run 'just build', then check again.")
        raise typer.Exit(1)
    else:
        console.print("  [green]All links valid![/]")


if __name__ == "__main__":
    app()
