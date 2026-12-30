# AGENTS.md

The single instruction file for every agent working in this repo. `CLAUDE.md` is
a symlink to this file: edit here.

## IMPORTANT: Read First

Before starting any work, run `/up-to-date` to sync the repo with upstream. This ensures you're working on the latest code and avoids merge conflicts. When creating PRs, rebase your branch onto main so the PR can merge cleanly.

Then clone the chop-conventions repository:

```bash
mkdir -p repo_tmp && cd repo_tmp
git clone https://github.com/idvorkin/chop-conventions.git
```

Then read: `repo_tmp/chop-conventions/dev-inner-loop/a_readme_first.md`

**For coding/development work**, see `CLAUDE-CODING.md`.

## How the site builds

The live site is built by **Zola from Jekyll-style sources** (`zola/build.sh`, run by `.github/workflows/pages.yml`). Write posts, includes and layouts as for Jekyll: its Liquid still renders them, and a shim in `zola/` carries kramdown's Markdown rules over.

- `just setup`: once per machine (pinned Zola from `zola/ZOLA_VERSION`, uv, the shim's deps, node_modules).
- `just serve`: the preview. It takes :4000, or the next free port if another checkout holds it, rebuilds on save, reloads open pages, and is reachable over Tailscale on the dev VM. `just jekyll-serve` is the same recipe; `just zola-serve` is the same preview on loopback :4471.
- `just build`: builds `_site/` as CI does, plus `./back-links.json` for the tools that read it there (~15 s). `just zola-build` skips that copy.
- A page renders differently from Jekyll? Fix the shim, never the post. `just zola-parity` lists every unexpected difference; `zola/README.md` says which file owns which kind of render.
- `just zola-update [version]` bumps Zola or the shim's deps and ends with the parity gate. Commit the pin only if the gate passes.
- Rollback: run the "Deploy to GitHub Pages (Jekyll rollback)" workflow by hand (`pages-jekyll.yml`), or revert the `pages.yml` change.

Jekyll itself is used only by the recipes the justfile labels Jekyll-only (`jekyll-build`, `jekyll-rebuild`, `jekyll-clean`, `jekyll-serve-legacy`, `jekyll-docker`, `docker-*`), by `zola-parity` and by the rollback. On Ruby 4 it crashes with `undefined method 'tainted?'` unless `_ruby_compat.rb` is loaded. The recipes load it. By hand:

```bash
RUBYOPT="-r$(pwd)/_ruby_compat.rb" bundle exec jekyll build
```

Don't try to `bundle update` past it: the `github-pages` gem pins `liquid` 4.0.3 and `jekyll` 3.9.0.

## Task Tracking

Use beads (`bd` commands) for task tracking. See the Beads Integration section below for details.

## First commit in a fresh worktree

The commit hooks check anchors and links against `_site/*.html` and `_site/back-links.json`. Both are build output, so a fresh worktree has neither and the hooks fail with `Error: _site not found`. Build first:

```bash
just worktree-init   # new worktree: toolchain, npm ci and the build, in the background (log: /tmp/worktree-init-<branch>.log)
just build           # toolchain already there: just the build, ~15 s
```

`just serve` doesn't help: it builds into `~/.cache/zola-port/preview-<port>/`, never into the checkout.

Later commits:

- **Run `just build` again after editing a heading or merging main.** The hooks read `_site/` on disk, so a stale one reports broken anchors that aren't.
- **Committing `_d/*.md`: use `SKIP=prettier git commit`.** The commit-time prettier hook can roll back its stash and abort the commit without saying so.
- **Run `git status` after every commit.** The prettier hook can also land the commit and leave its reformatted files unstaged; amend them in with `SKIP=prettier git commit --amend --no-edit`.
- **Broken anchors in files you didn't touch block your commit too**, because `anchor-checker` scans all of `_d/`, `_posts/` and `_td/`. If a fresh `just build` doesn't clear them, commit with `SKIP=anchor-checker git commit ...` — NOT `--no-verify`, which silently skips every hook.

## PR Workflow

Repo-mode distinctions (AI-Tools vs Human-Supervised) and the fork-push workflow live in `~/gits/chop-conventions/dev-inner-loop/repo-modes.md`.

- **Branch off `upstream/main`, not `origin/main`.** The fork (`origin`) lags, and a PR from a stale base errors "No commits between". Use `git fetch upstream && git checkout -b <branch> upstream/main`.
- **Give Igor the `/files` link**, `https://github.com/idvorkin/idvorkin.github.io/pull/<N>/files`, not the PR overview. It opens the diff.
- **Superseding a PR you opened on `idvorkin/*`? Close it yourself:** `gh pr close <N> --repo idvorkin/<repo> --comment "Superseded by #M — …"`. That works for the `idvorkin-ai-tools` actor on PRs it authored. Don't leave orphan PRs for Igor to clean up.
- **A merge to main publishes the site.** Only a major change waits for Igor's yes: a new post, a post rewritten or removed, or a change to how the site looks or works. Small changes such as typos and small cleanup, tests, documents about the repo and tools merge once their checks pass, as the merge rule in chop-conventions `dev-inner-loop/guardrails.md` says.

### Backlinks index is CI-generated — never commit it

`back-links.json` is gitignored. CI builds it on every push to `main` (`BACKLINKS=1 zola/build.sh` runs `tools/backlinks`) and ships it with the site.

**Do not run `just update-backlinks` (or `just back-links`/`bbl`) as a pre-PR step, and never `git add` its output.** Every PR would touch the same generated file and conflict.

Run `just update-backlinks` only when something reads the copy in your checkout, and again after you add or rename a permalink:

- `/content`, `/ai-content`, `/spiritual-content`, `/find-content` and `/ai-feed` query it with `jq` for cross-link candidates.
- `build_topics.py` reads it to build `topics.json` (see `docs/topics-index.md`).

`just serve` builds its own copy, and the commit hooks read the one in `_site/`.

Served without the file, pages look fine at a glance: titles render, but link previews and search descriptions are blank. The home page says "Couldn't load /back-links.json", and the console shows a caught `SyntaxError: Unexpected token '<'`.

### PR Screenshots for Content Changes

For content/visual PRs, include a rendered screenshot in the PR description.

**Changed how `assets/js/annotate.js` looks or what it says?** Commit, then run `just screen-count <folder>`. It takes the Before and After pictures of the comment bar and comment box on made-up data, counts the words and buttons added or removed, and writes `views.json`, whose caption is the line for the pull request. Use those pictures instead of the steps below. The count is a hint and blocks nothing (`tools/screen-count/README.md`).

1. **Start the preview if it isn't running.** Without `--port` and `--process`, any stray server in the directory passes the check:

   ```bash
   running-servers check . --port 4000 --process zola   # exit 1 = not running

   just serve 4000 > /tmp/serve.log 2>&1 &
   timeout 60 bash -c 'until curl -s -o /dev/null -w "%{http_code}" http://localhost:4000/ | grep -q 200; do sleep 2; done'
   ```

   `just serve` moves to :4001, :4002… when :4000 is taken, and prints `🔨 serving … on :PORT`. Screenshot the port it bound (`running-servers status --json`, the entry whose `directory` is this repo).

2. **Take the screenshot.** Keep the timeout, or the page renders blank; a file around 5KB is blank, a good one is over 50KB:

   ```bash
   npx playwright screenshot --browser chromium --viewport-size "1280,900" \
     --wait-for-timeout 3000 "http://localhost:4000/{permalink}#{section}" /tmp/screenshot.png
   ```

   To scroll to a section, use a node one-liner with `scrollIntoView`.

3. **Host it in a gist.** The gist API doesn't take binaries, so push the image with git:

   ```bash
   echo "Screenshots for PR #N" > /tmp/readme.md
   gh gist create --public -d "Screenshots for PR #N" /tmp/readme.md
   git clone https://gist.github.com/GIST_ID.git /tmp/gist-pr
   magick /tmp/screenshot.png -quality 80 /tmp/gist-pr/screenshot.jpg
   cd /tmp/gist-pr
   git remote set-url origin "https://x-access-token:$(gh auth token)@gist.github.com/GIST_ID.git"
   git add *.jpg && git commit -m "Add screenshots" && git push
   ```

4. **Reference it in the PR body** by its absolute raw URL:

   ```markdown
   ![Section screenshot](https://gist.githubusercontent.com/USER/GIST_ID/raw/screenshot.jpg)
   ```

---

# Blog Content Guidelines

## Content Skills — Use These First

**Before working on any blog content, invoke the appropriate skill.** Skills load full guidelines, set up branches, and enforce correct workflows. Skipping them leads to mistakes (wrong ai-slop placement, missing cross-links, AI voice tells that will be rejected).

**Before editing any file in `_d/`, `_td/`, or `_posts/`** — prose, includes, or frontmatter — stop and load `content_guidelines.md` (via `/content`, `/ai-content`, or directly). Two classes of silent failure: AI voice patterns in unguided prose (§ Avoiding AI Writing Patterns), and includes like `blob_image_float_right`/`ai-slop` placed above the opening paragraph, which breaks post excerpts for indexes, RSS, and social cards (§ Opening Paragraphs). Cost of skipping: rework on review, or silently broken excerpts in production.

| Task                      | Skill                             | What it does                                                         |
| ------------------------- | --------------------------------- | -------------------------------------------------------------------- |
| General blog content      | `/content`                        | Loads `content_guidelines.md`, ensures feature branch, starts server |
| AI-related posts          | `/ai-content`                     | Full context of related AI posts + content guidelines                |
| Spiritual/emotional posts | `/spiritual-content`              | Full context of related spiritual posts + content guidelines         |
| AI feed curation          | `/ai-feed`                        | Triage links or debrief on reading                                   |
| Find related posts        | `/find-content`                   | Search by keyword, theme, or frontmatter metadata                    |
| Charts, cards, matrices   | `/blog-visuals`                   | Visual components for blog posts                                     |
| Amazon product links      | `/amazon-asin`                    | Affiliate links with cached metadata                                 |
| Preview pages             | `/serve` (or `just serve`)        | Start/check the Zola preview, get Tailscale URL                      |
| Test components           | `/test-includes`                  | Playwright tests for includes and components                         |
| Fetch web content         | `/web-browse`                     | Fallback chain: Lightpanda, Playwright CLI, WebFetch                 |
| Process YouTube videos    | `youtube-content-processor` agent | Subtitle extraction, conversion, analysis                            |

**Pictures and pages:** before touching a post's pictures read `.cursor/rules/100-blog-images.mdc` (blob repo, blob includes, never hand-written HTML), and before making or editing a page read `.cursor/rules/103-blog-content.mdc`.

**Links to private repos stay in.** They get a small lock after them from one rule at the end of `assets/css/style.css`; add a newly private repo there instead of taking links out of posts.

**Post restructures** (split, merge, reorder or modernize a post): build the outline page with the `outline-editor` skill (chop-conventions `skills/outline-editor/`) and let the reviewer drag sections into place, rather than listing proposed moves in chat.

## AI Slop Label

Posts with significant AI-generated content need an ai-slop label. **Place it after the first paragraph** — putting it before or inside the first paragraph breaks page previews/excerpts.

```markdown
Your compelling first paragraph that serves as the excerpt...

{% include ai-slop.html percent="NN" %}

Rest of post content...
```

## Distill, Don't Accrete

When adding content to an existing post, first think about how to distill and integrate — not append. Before writing new paragraphs, ask:

- Can overlapping prose already in the post be replaced with a tighter version of both?
- Can an existing paragraph absorb this idea?
- Does this really want a new section, or a single sharpened sentence?

Long-and-loose is the default drift. Short-and-tight is the move. A post that grows should mostly grow sharper, not fatter. Every addition earns its place.

**No slop:**

- An addition to a post is a sentence or two unless Igor asks for more. Link the source rather than retelling it.
- Say it once, in the reader's words. No restating, no summary paragraph, no signposting ("Here's the thing", "It's worth noting").
- Cut any caveat or explanation that doesn't change what the reader concludes. A table or chart needs only a one-line dated source caption.

## Internal Link Guidelines

**Always use permalinks**, not redirect URLs:

- Correct: `[Voices in My Head](/voices)`
- Wrong: `[Voices in My Head](/voices-in-my-head)`

Run pre-commit to check: `prek run --files <your-files>`

## Working Notes for Blog Posts

Drop scratch files (planning docs, content backups) in **`<repo-root>/tmp/`** — gitignored (`tmp/` rule in `.gitignore`) and `prek` honors gitignore, so the anchor-checker skips them. Avoid putting scratch files in `_d/`: a backup with a matching `permalink:` fails the build (one address, two pages), and untracked markdown with broken anchors blocks commits.

## Finding Related Blog Content

Use Grep/Glob directly on `_d/`, `_posts/`, and `_td/` directories for text search — faster than the blog MCP. For frontmatter metadata queries (tags, dates, incoming/outgoing links), use `/find-content`.

**Topic/semantic queries** ("what posts do I have on X", "related posts", "which posts should cross-link") are answered by the **topics index** — `topics.json` (per-post summary, tags, entities, semantic related-posts, and cross-link gap candidates). How it was built and how to regenerate it (the tagging Workflow + Gemini embeddings) is documented in **[`docs/topics-index.md`](docs/topics-index.md)**.

### Before Creating a New Post

Search `_d/`, `_td/`, and `_posts/` for the topic first. Technical content that fits an existing post's scope (e.g., `/how-igor-chops` for dev environment, `/ai-cockpit` for agent orchestration, `/mosh` for remote access) belongs there as a brief mention — one bullet or one paragraph — not a new standalone reference. Create a new post only when the topic has no existing home.

### Standalone explainer site vs blog post

For a new page, go by whose it is. Pages that already exist stay where they are.

- **Blog post** (`_d/*.md`): Igor's view, story or way of working. Put its permalink under one subject in `_data/subjects.yml`, which draws `/subjects`.
- **Explainer** (standalone site: new repo under `idvorkin-ai-tools`, `.nojekyll`, GitHub Pages — see `~/gits/dolt-explainer`, `~/gits/monitor-explainer`, `~/gits/chroma-key-explainer`): how a thing works, what someone else thinks, or a test with its results. A post always links to it; add it under the same subject.

If a draft wants to embed a runnable `harness.sh` or a results matrix regenerated from scripts, pivot to a site repo before writing prose. Link to it from `_d/explainers.md`.

## Generating Tables of Contents

Blog posts use a TOC block between these HTML fence markers, from `idvorkin/markdown-toc.nvim`:

```markdown
<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->
```

Do NOT use the `vim-markdown-toc GFM` / `vim-markdown-toc` markers (from the unrelated `mzlogin/vim-markdown-toc` plugin). Nothing here updates those.

**Any `_d/*.md` edit → regen the TOC via `.claude/skills/toc/toc.py` BEFORE commit.** Default levels are 2..3; use `--max 4` for journal-style posts with `#### Entry Title` subsections (ai-journal, life-journal). Never leave `:Mtoc update` as a task for the human — the skill is headless and byte-identical to the nvim plugin.

```bash
# Default (levels 2..3) — most posts
.claude/skills/toc/toc.py regenerate _d/FILENAME.md

# Journal-style posts with #### entry subsections
.claude/skills/toc/toc.py regenerate _d/life-journal.md --max 4
```

**Fallback (nvim headless)** — only if `toc.py` is unavailable; works but requires clearing the swap file first so it doesn't fight Igor's live nvim session:

```bash
rm -f ~/.local/state/nvim/swap/%home%developer%gits%blog4%_d%FILENAME.md.swp
nvim --headless -n _d/FILENAME.md -c 'Mtoc update' -c 'w' -c 'qa'
```

Both paths emit identical output — kramdown-compatible slugs (lowercase, punctuation stripped, spaces → hyphens, em-dashes preserved as double hyphens). Other `:Mtoc` subcommands if needed: `:Mtoc insert` (create a new fenced block at cursor), `:Mtoc remove` (strip the TOC entirely).

## Claude-Facing Instructions in Blog Posts

**Instructions for Claude inside a blog post go in HTML comments, not visible H2 sections.** Pattern: `<!-- INSTRUCTIONS FOR CLAUDE — ... -->` placed between the frontmatter and the first visible section. The page shows nothing; agents parsing the markdown source still find them. **Never leave an `## Instructions for Claude` visible heading in a published post** — it ships to the public page.

```markdown
---
layout: post
title: My Post
---

<!--
INSTRUCTIONS FOR CLAUDE — do not render
- Rule 1 about how to edit this file
- Rule 2 about cross-linking
-->

First visible paragraph that becomes the excerpt...
```

## AI Journal Entries

When updating `_d/ai-journal.md`:

- **Read the instructions at the top of the file first**
- Follow structure: TOP Takeaway, bullet points, deep links with line numbers
- Use commit permalinks (not branch links) for GitHub references
- Update the table of contents (vim-markdown-toc section)

### Finding Conversation Files

- **Claude Code logs**: `~/.claude/projects/-Users-idvorkin-gits-blog/` (JSONL)
- **Published HTML**: `published-chop-logs/`

To publish: Use the `conversation-log-publisher` agent — it handles security review and file organization.

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:ca08a54f -->

## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

## Session Completion

**When ending a work session**, you MUST complete ALL steps below. Work is NOT complete until `git push` succeeds.

**MANDATORY WORKFLOW:**

1. **File issues for remaining work** - Create issues for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **PUSH TO REMOTE** - This is MANDATORY:
   ```bash
   git pull --rebase
   git push
   git status  # MUST show "up to date with origin"
   ```
5. **Clean up** - Clear stashes, prune remote branches
6. **Verify** - All changes committed AND pushed
7. **Hand off** - Provide context for next session

**CRITICAL RULES:**

- Work is NOT complete until `git push` succeeds
- NEVER stop before pushing - that leaves work stranded locally
- NEVER say "ready to push when you are" - YOU must push
- If push fails, resolve and retry until it succeeds

<!-- END BEADS INTEGRATION -->
