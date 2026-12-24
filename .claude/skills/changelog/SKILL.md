---
name: changelog
description: Generate weekly changelog entries for blog and all GitHub repos. Use when asked to summarize changes, update the changelog, or at the end of a productive week. Analyzes git history across repos and creates curated summaries with deep links.
allowed-tools: Read, Grep, Glob, Edit(_d/changelog.md), Bash(.claude/skills/changelog/partial_week.py:*), Bash(.claude/skills/changelog/changed_files.py:*), Bash(.claude/skills/changelog/scan_repos.py:*), Bash(.claude/skills/toc/toc.py:*), Bash(gh api repos/idvorkin*), Bash(date:*), Bash(TZ=America/Los_Angeles date:*)
---

# Changelog Generator

Generate weekly changelog entries for the blog and other GitHub repos with deep links.

## When To Use

- When asked to summarize recent blog changes
- When asked to update the changelog
- At the end of a productive week of work
- When asked "what changed this week"
- When asked to review changes across all repos

## Workflow

### 0. Clear a partial week (always, before Step 1)

The changelog has one entry per ISO week. If an earlier mid-week run left an entry for the current week, delete it and regenerate the whole week from git. Never add to it: a patched entry comes out lopsided, with changes mentioned twice.

```bash
.claude/skills/changelog/partial_week.py check
```

| JSON field              | Action                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------- |
| `"is_monday": true`     | Weekly-rollup day. Go to Step 1.                                                      |
| `"should_merge": false` | No entry for this week. Go to Step 1.                                                 |
| `"should_merge": true`  | **You must run the delete below before Step 1.** Take `START_DATE` from `start_date`. |

```bash
.claude/skills/changelog/partial_week.py delete    # --dry-run to preview
```

This removes the `## Week of …` section and its TOC entries. Before going on, check that the JSON shows `"section_removed": 1, "toc_entries_removed": 1` and that `grep -c "^## Week of $START_DATE" _d/changelog.md` prints `0`.

### 1. Determine Time Range

If Step 0 set `START_DATE`, use that. Otherwise, if the `check` JSON has `checked_through` (read from the newest entry's `_Checked through YYYY-MM-DD HH:MM PT_` line), resume from it: pass its date as `--since` to the helper scripts and drop anything committed or merged at or before that timestamp, since the previous entry already covers it. Otherwise default to the last 7 days, or use user-specified range.

**End every entry with a resume point.** Under the commit-count line, add `_Checked through YYYY-MM-DD HH:MM PT; next entry starts from here._`, taking HH:MM from `TZ=America/Los_Angeles date +%H:%M` in the same command as the final scan — never estimated. Without it, merges that land after the run but before the week boundary fall between two entries.

```bash
# Get commits from last 7 days (default)
git log --since="$(date -d '7 days ago' +%Y-%m-%d)" --oneline upstream/main | wc -l

# Or specific date range
git log --since="2026-01-25" --until="2026-02-01" --oneline upstream/main

# Or from Step 0's START_DATE through today
git log --since="$START_DATE" --oneline upstream/main
```

### 2. Identify Changed Content Files

`changed_files.py` ranks the files by how often they changed:

```bash
.claude/skills/changelog/changed_files.py --since "$START_DATE" --limit 20
```

Output shape: `[{"path": "_d/ai-journal.md", "change_count": 8}, ...]`, sorted by count descending with alphabetical tie-break. Defaults to `_d/` and `_posts/` prefixes; pass `--prefixes _d/,_posts/,_includes/` to widen. Pass `--branch main` for a local-only repo.

### 3. Read Actual Content Diffs (NOT commit messages!)

**IMPORTANT**: Descriptions must be based on the ACTUAL CONTENT added, not commit messages. Commit messages are often vague or misleading.

For blog content, read the diffs to see what was actually written:

```bash
# Get the actual content diff for a file
git diff upstream/main~N..upstream/main -- _d/ai-journal.md | head -200

# For a specific commit
git show COMMIT_HASH -- _d/filename.md
```

**What to extract from diffs:**

- New section headers (what topics were added?)
- Key concepts, frameworks, or models introduced
- Specific examples or case studies
- Quotes or references to external sources
- Tables, lists, or structured content

**Example - BAD (from commit message):**

> "Add spiritual health content"

**Example - GOOD (from actual diff):**

> "Vanaprastha framework: 4-stage Hindu life model (Brahmacharya→Grihastha→Vanaprastha→Sannyasa). Three obstacles: 'None' identity trap, Santa in the Church, Tyranny of Time."

For other repos, get diff summaries:

```bash
# Get commit with file changes and patch preview
gh api repos/idvorkin/REPO/commits/HASH \
  --jq '{message: .commit.message, files: [.files[] | {name: .filename, patch: .patch[0:500]}]}'
```

### 4. Generate Changelog Entry

**A changelog is a list of what changed. It is not an essay, a summary of the posts, or the story of how the work happened.**

Create the entry in `_d/changelog.md` with this shape:

```markdown
## Week of YYYY-MM-DD

_N commits this week_

### [Blog theme or post title]

- **[Post title](/permalink#section)** - what changed, ≤ 25 words, with [the words each commit backs](https://github.com/idvorkin/idvorkin.github.io/commit/SHORTHASH) linked inline.

### Infrastructure & CI (YYYY-MM-DD)

- **[Item](…/commit/SHORTHASH)** - [what it does](…/commit/SHORTHASH), [and the follow-up](…/commit/SHORTHASH2).
```

**Rules (hard, not style preferences):**

1. **One bullet per change, one line each.** ≤ 25 words of text. No second sentence: if it needs two, it is two bullets or too much detail.
2. **A new post is one bullet**: `**[Title](/permalink#anchor) (new post!)** - the thesis in one sentence.` with the commit linked on a phrase of that sentence. Never walk through the post's sections.
3. **No quotes** — not from posts, not from commit messages, not from Igor.
4. **No process narration** — not "Igor asked…", not "Codex handled…", not "three viewers went on a pick sheet". Say what shipped.
5. **No numbers unless the number is the change** ("3,600 lines of Python removed" yes; costs, turn counts, percentages no).
6. **Small fixes fold into one bullet per repo.**
7. **Other repos**: bold repo line with a ≤ 6-word description, then ≤ 3 bullets of ≤ 20 words. A repo with one change gets one bullet.
8. **Links go inline, on the words they back — never a trailing run of icons or `([blog](…))`.** The bold title links to the blog anchor (posts) or the main commit (everything else); each phrase links to the commit that actually did that thing (read it with `git show --stat`). Every bullet has at least one link. Only if a bullet truly has no phrase to anchor a commit, one trailing `([commit](…))` is allowed.
9. **Whole week ≤ 45 lines** including headings and blank lines. Over budget: cut bullets, do not lengthen lines.
10. **Describe the content, not the commit message** (Step 3) — but in one line.
11. **Skip repos with nothing of Igor's**: forks whose window commits are all upstream contributors or release bots, dependabot-only repos, and mirrors (blog7) that repeat a commit already listed.
12. **The week is Pacific time**: `Week of YYYY-MM-DD` covers the seven days ending that date in America/Los_Angeles. Don't list the previous week's changelog commit.
13. **Verify before writing**: every commit hash is 9 characters and resolves (`gh api repos/<org>/<repo>/commits/<sha>`), and every `#anchor` matches a heading (`.claude/skills/toc/toc.py slug "Heading"`).

**Important — unique section names**: Every `###` heading must be unique across the _entire_ file, not just the current week. Duplicate headings produce duplicate Markdown TOC anchors (`#other-projects`, `#other-projects-1`, …) which are confusing and break deep links.

- For "Other Projects" sections, always append the week date: `### Other Projects (YYYY-MM-DD)` (e.g. `### Other Projects (2026-04-12)`). Never use month names like `(April)` since they repeat across weeks.
- If you use any other recurring theme name (e.g. "Infrastructure"), append the week date too if that name already appears earlier in the file: `### Infrastructure (YYYY-MM-DD)`.
- When updating the TOC, use the exact slugified anchor that matches the heading (e.g. `[Other Projects (2026-04-12)](#other-projects-2026-04-12)`).

### Deep Link Format

Make everything clickable, inline. Put each link on the words it backs, so a bullet with three commits has three linked phrases:

```markdown
- **[iCloud sync](https://github.com/idvorkin/exercise-analyzer/commit/eb307c575)** - Sets and workouts [reach every device](https://github.com/idvorkin/exercise-analyzer/commit/eb307c575), [edits included](https://github.com/idvorkin/exercise-analyzer/commit/dae2c085e); recordings save to [their own Photos album](https://github.com/idvorkin/exercise-analyzer/commit/d93a1ef6f).
- **[What's Left in Engineering?](/whats-left#job-2-keep-the-code-changeable-by-agents) (new post!)** - With agents writing the code, [two jobs remain](https://github.com/idvorkin/idvorkin.github.io/commit/a02331764): iterate on the job to be done, keep code changeable by agents.
```

- **Blog link**: on the bold title (`**[Title](/permalink#section-anchor)**`), or on the phrase naming the page when a bullet covers two pages (`The [eulogy](/eulogy) song [plays inline](…/commit/SHA)`).
- **Commit link**: on the phrase describing what that commit did. Reword minimally to create an anchor; don't lengthen the line.

Use short commit hashes (first 9 chars).

### 5. Finding Section Anchors

To find the correct section anchor for a blog post:

```bash
# Get headers from a file
grep "^#" _d/filename.md | head -20
```

Section anchors are slugified headers:

- `### My Section Title` → `#my-section-title`
- `### AI & Machine Learning` → `#ai--machine-learning`

## Example Output

**BAD — vague, from commit messages:**

```markdown
- **Software Survival 3.0** - Added Steve Yegge's framework
```

**BAD — the essay:**

> **[/token-management](/token-management)** — "I rent the most expensive brain I can get" stopped being the whole answer: Igor can burn through a \$200/month plan, and the model he actually wants runs out before the plan around it does. The post opens with OpenRouter's price list as of September 18… _(eleven more sentences, three quotes, five numbers, a file-rename anecdote)_

**GOOD — one line per change, specific, linked:**

```markdown
## Week of 2026-09-21

_58 commits this week_

### New posts

- **[How I Manage AI Tokens](/token-management) (new post!)** - [Route work by subscription-window pace](https://github.com/idvorkin/idvorkin.github.io/commit/25aeb037c), not model quality; quota-axi reads every CLI's quota in one second.
- **[AI Orchestrators](/ai-orchestrator) (new post!)** - An orchestrator is [everything around the agent](https://github.com/idvorkin/idvorkin.github.io/commit/e462fbf19); ten breaks, each adding one block.

### Other Projects (2026-09-21)

**[exercise-analyzer](https://github.com/idvorkin/exercise-analyzer)** (iPhone exercise form analyzer)

- **[Split squats recognized and scored](https://github.com/idvorkin/exercise-analyzer/commit/6d617d87c)** - [tracks hip height over the lower foot](https://github.com/idvorkin/exercise-analyzer/commit/6d617d87c), so a plate hiding the head no longer reads as swings.
- **[Chart zoom and pan](https://github.com/idvorkin/exercise-analyzer/commit/307099851)** - pinch, drag; [a sideways swipe pans](https://github.com/idvorkin/exercise-analyzer/commit/307099851) instead of navigating back.
```

The GOOD version is specific (it names the actual change, read from the diff), short (one line, no quotes), and every link sits inline on the words it backs.

## Common Themes to Look For

| Theme          | Files to Check                                   | Keywords                  |
| -------------- | ------------------------------------------------ | ------------------------- |
| AI/Tech        | `ai-*.md`, `how-igor-chops.md`                   | AI, coding, CHOP          |
| Health         | `*-pain.md`, `physical-*.md`                     | pain, exercise, health    |
| Spiritual      | `spiritual-*.md`, `religion.md`, `meditation.md` | spiritual, meditation     |
| Life Planning  | `gap-year.md`, `y20*.md`, `retire.md`            | goals, planning           |
| Infrastructure | `.claude/`, `scripts/`, `_plugins/`              | fix, improve, add command |

## Update TOC

After adding a new week, regenerate the TOC with the `toc` skill — don't hand-edit:

```bash
# Rewrites TOC between <!-- vim-markdown-toc-start --> and -end --> markers
.claude/skills/toc/toc.py regenerate _d/changelog.md

# Catches duplicate ### headings that would produce broken anchors
.claude/skills/toc/toc.py validate _d/changelog.md

# One-shot slug computation for deep links you write by hand
.claude/skills/toc/toc.py slug "Some Heading Text"
```

The tool uses the same kramdown algorithm as `idvorkin/markdown-toc.nvim`'s `:Mtoc update`, so output is byte-identical whether you run the Python tool or the nvim command. Full docs at `.claude/skills/toc/SKILL.md` (also invocable as `/toc`).

## Cross-Repo Changelog

### Scan Active Repos + Their Commits (one call)

`scan_repos.py` lists every active repo and its commits, fetching in parallel:

```bash
# Default: both orgs (idvorkin + idvorkin-ai-tools), parallel fetches
.claude/skills/changelog/scan_repos.py --since "$START_DATE"

# Narrow orgs or widen the fetch
.claude/skills/changelog/scan_repos.py --since "$START_DATE" \
  --orgs idvorkin \
  --max-workers 16 \
  --commit-limit 20
```

Output shape (JSON, sorted by `(org, name)` for deterministic diffing):

```json
[
  {
    "org": "idvorkin",
    "name": "idvorkin.github.io",
    "pushed_at": "2026-04-16T14:42:00Z",
    "commits": [
      {
        "sha": "049000327",
        "message": "content: ...",
        "date": "2026-04-16T14:40:00Z"
      }
    ]
  }
]
```

A repo whose fetch fails comes back with `"commits": []` and doesn't stop the scan, so check any repo you expected to see commits from.

Don't be lazy — use GitHub deep links whenever possible: commit links, file links, section anchors.

### Scope: all public repos under both orgs

**Include every public repo under `idvorkin` and `idvorkin-ai-tools`** — do not filter to a curated list. `scan_repos.py` lists everything via `gh repo list --visibility public` and drops repos with no commits in the window.

Common categories encountered in practice (for shape, not a whitelist):

| Example repos                         | Typical surface area                                                |
| ------------------------------------- | ------------------------------------------------------------------- |
| `idvorkin.github.io`                  | Blog content, new posts                                             |
| `chop-conventions`                    | CHOP skills, shared CLAUDE.md, conventions (its own section, below) |
| `Settings`                            | Dotfiles, Rust tools, tmux/shell                                    |
| `nlp`, `tony_tesla`, `tony_assistant` | AI/NLP/voice experiments                                            |
| `*-explainer`                         | Visualization apps with deployments                                 |
| `idvorkin-ai-tools/*`                 | AI-written tools, forks, PR bots                                    |

### chop-conventions is its own section, not an "Other Project"

**When `chop-conventions` has activity in the window, it gets its own `### chop-conventions (YYYY-MM-DD)` section at the same level as "Infrastructure & CI"**, not a block under "Other Projects". It holds Igor's CHOP workflow and is usually the most important cross-repo story of the week.

Section layout precedence, when all are present:

1. `### [theme sections for blog content]` — AI Journal, new posts, major restructures
2. `### Infrastructure & CI (YYYY-MM-DD)` — CI, workflows, back-links, cross-links
3. `### chop-conventions (YYYY-MM-DD)` — skills, workflow hardening, shared CLAUDE.md
4. `### Other Projects (YYYY-MM-DD)` — Settings, blob, explainers, samples, one-offs

If `chop-conventions` has zero commits in the window (rare), drop the section entirely rather than leaving an empty heading.

### Cross-Repo Entry Format

**For regular repos** (link repo name to GitHub):

```markdown
**[Settings](https://github.com/idvorkin/Settings)** (dotfiles & tools)

- Added [terminal tab switching](https://github.com/idvorkin/Settings/commit/HASH) command
```

**For explainers/apps with deployments** (link name to deployment, `repo` to the repo):

```markdown
**[monitor-explainer](https://monitor-explorer.surge.sh)** (visualization, [repo](https://github.com/idvorkin/monitor-explainer))

- Added [comprehensive content](https://github.com/idvorkin/monitor-explainer/commit/HASH)
```

### Link Patterns

| Type          | Name Links To   | Commits                                         |
| ------------- | --------------- | ----------------------------------------------- |
| Regular repo  | GitHub repo     | Inline on the phrases each commit backs         |
| Explainer/app | Live deployment | `repo` link in the header + inline commit links |

Commit URL: `https://github.com/idvorkin/REPO_NAME/commit/SHORTHASH`.

## Commit Message

When committing changelog updates:

```
Add changelog entry for week of YYYY-MM-DD

Summarizes N commits across themes:
- Theme 1: brief description
- Theme 2: brief description
- Other projects: brief description
```

## Tests for the helper scripts

```bash
cd .claude/skills/changelog && uv run --with typer --with rich python -m unittest
```
