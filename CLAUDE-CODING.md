# Coding & Development Guidelines

This file contains coding-specific conventions for the blog. For content/writing guidelines, see `CLAUDE.md`.

## Build/Test/Lint Commands

- Build TypeScript: `just js-build`
- Watch for changes: `just js-watch`
- Run unit tests (fast): `just fast-test`
- Run E2E tests: `just e2e-test`
- Update Playwright: `just pw-update`. Stay on the newest version that is at least a week old. After a bump, each machine needs the new test browser once: `npx playwright install chromium --only-shell`
- Run specific test: `npx vitest run src/__tests__/main.test.ts`
- Run tests in watch mode: `just js-test-watch`
- Check code formatting: `just js-lint`
- Format code: `just js-format`
- Validate code (typecheck + lint): `just js-validate`
- Preview the site: `just serve` (Zola; old name `just jekyll-serve`; usually already running at http://localhost:4000)
- Rebuild the local backlinks index (for `jq` queries / after renaming a permalink — CI generates the deployed copy, never commit the output; see `CLAUDE.md`): `just update-backlinks`. `just serve` builds its own copy into the preview, so local preview needs no manual step.

## Test Driven Development (TDD)

FOR EVERY NEW FEATURE OR BUGFIX, follow TDD:

1. Write a failing test that correctly validates the desired functionality
2. Run the test to confirm it fails as expected
3. Write ONLY enough code to make the failing test pass
4. Run the test to confirm success
5. Refactor if needed while keeping tests green

## Test Structure

- Unit tests (Vitest): Located in `src/__tests__/`
- E2E tests (Playwright): Located in `tests/e2e/`

Logic lives in `src/` modules with Vitest tests. Pages and `_includes/` stay thin: they call a module and keep no decisions of their own (humble object, as `src/den-viewer.ts` and `src/featured-collapse.ts` do). Every new feature or bugfix gets a unit test.

E2E only checks what needs a real browser:

- `tests/e2e/smoke.spec.ts` is the one data-driven "loads, no JS errors" check. A new page gets a row there, not its own "loads correctly" or "no JavaScript errors" test.
- Other e2e tests cover real interactions and boundaries: clicks, keys, focus and gestures, the clipboard and popups, cross-origin tabs and storage, layout and pixels, animation, real Pagefind search, and third-party widgets.
- Don't re-check in e2e what a unit test already pins (state, strings, URL building). If logic is only reachable from a browser, move it into `src/` first.

## Code Style Guidelines

- Use TypeScript for all new code with strict typing
- Follow existing patterns in the codebase
- Export functions deliberately, keep helpers private
- Check document.readyState before DOM manipulation
- Prefix console.logs with emojis for easier debugging
- Handle errors gracefully with fallback content
- All code files MUST start with a brief 2-line comment explaining what the file does (prefix: "ABOUTME: ")

### Naming

Names MUST tell what code does, not how it's implemented or its history:

- NEVER use implementation details in names (e.g., "ZodValidator", "MCPWrapper")
- NEVER use temporal context (e.g., "NewAPI", "LegacyHandler", "ImprovedInterface")
- Good: `Tool`, `RemoteTool`, `Registry`, `execute()`
- Bad: `AbstractToolInterface`, `MCPToolWrapper`, `ToolRegistryManager`

### Code Comments

- Comments should explain WHAT the code does or WHY it exists
- NEVER add comments about "improved", "better", "new", or what used to be there
- NEVER remove existing comments unless you can PROVE they are false
- NEVER refer to temporal context in comments ("recently refactored", "moved")

## Development Workflow

- Run `just js-build` after TypeScript changes
- Check the preview at http://localhost:4000 when developing
- When running e2e tests, always use headless mode (not `--debug`)

### Running the Preview Server

**IMPORTANT:** For ALL local dev servers (Vite, the preview, etc.): bind to `0.0.0.0` for Tailscale/external access (`just serve` does this itself in the dev container). Kill stale servers before starting new ones on the same port. When changing directories, verify CWD is correct before running commands.

- **Default**: `just serve` (Zola, port 4000; reload rides on the same port)
- **Custom port**: `just serve 4002`
- **Run in background**: `just serve 4002 > /tmp/serve.log 2>&1 &`
- **Old name**: `just jekyll-serve [port] [ignored]` runs the same Zola preview; the Jekyll one is `just jekyll-serve-legacy`
- **On c-500X machines**: Use `http://c-500X:4000/page-name`

### Checking Running Servers

Use `/serve` to check or start the preview. Or run `running-servers status` directly.

## Systematic Debugging Process

YOU MUST find the root cause - NEVER fix symptoms or add workarounds.

1. **Read Error Messages Carefully** - they often contain the solution
2. **Reproduce Consistently** before investigating
3. **Check Recent Changes** - git diff, recent commits
4. **Find Working Examples** in the codebase and compare
5. **Form Single Hypothesis** and test minimally
6. **NEVER add multiple fixes at once** - test after each change

## Git & PR Workflow

### Basic Rules

- **Never fabricate or guess remote URLs or deployment URLs** — always verify by checking `git remote -v` or existing config files first
- Always work on a PR, never on main directly
- Start with fetch/rebase to get latest main
- Before starting work, get latest main branch

### Commit Guidelines

- **ALWAYS run pre-commit checks before committing**: `prek run --files <files>`
- **Generated JS files ARE committed** (assets/js/index.js, assets/js/index.js.map)
- Run `just js-build` before committing to ensure JS bundle is up to date
- Break commits into logical changes
- Never bypass commit hooks

### PR Best Practices

- Create new PR for each task
- **After creating a PR**, run `just update-pr-data` for dev banner
- **Never merge PRs yourself** - user must do this
- Before pushing, check PR is still open: `gh pr view <pr-number> --json state --jq '.state'`

### Post-Merge Cleanup

1. Verify PR is merged: `gh pr view <pr-number> --json state,merged`
2. Switch to main: `git checkout main && git pull`
3. Delete local branch: `git branch -d <branch-name>`
4. Delete remote branch: `git push origin --delete <branch-name>`
5. Clean up PR data: `just update-pr-data`

### PR Feedback Resolution

When resolving PR feedback:

1. Always commit and push changes after implementing feedback
2. Check for uncommitted changes before starting or finishing work
3. If uncommitted changes exist, ask user before discarding
4. The pr-feedback-resolver agent should always push changes to remote

## Beads Issue Tracking (Condensed)

Beads (`bd`) tracks work across sessions. Use for multi-session work with complex dependencies.

**Golden rule:** "If I needed to resume this work in 2 weeks with zero conversation history, would I struggle? If yes, use Beads."

**Use Beads when:** Work spans multiple sessions, has complex dependencies, or strategic context would be lost after compaction.

**Use TodoWrite when:** Work completes within current session, tasks are simple and linear.

### Session Start Protocol

At the beginning of EVERY session:

1. Check ready work: `bd ready --json`
2. Check in-progress: `bd list --status in_progress --json`
3. Read the `notes` field - contains session handoff context

### Progress Checkpointing

Update Beads notes at these moments (this is how we survive conversation compaction):

- When approaching 70% token usage (before compaction risk)
- After completing major milestones
- When hitting blockers or awaiting decisions
- At end of session before signing off

**Notes format:**

```
COMPLETED: [specific accomplishments]
IN PROGRESS: [current work state]
NEXT: [concrete next step]
BLOCKERS: [what's blocking, if any]
KEY DECISIONS: [important choices made]
```

### Key Commands

```bash
bd ready --json                    # Find work ready to start
bd list --status in_progress       # Your active work
bd show <id>                       # Issue details
bd update <id> --status in_progress  # Claim work
bd close <id>                      # Mark complete
```

For full beads documentation, run `bd --help` or see the beads skill.

## Utilities

### Temporary Files

Use `repo_tmp/` directory (gitignored) instead of `/tmp/`.

### Opening Files for Review

Use `rmux_helper side-edit` to open files in a side nvim pane (reuses the same pane across calls):

```bash
rmux_helper side-edit /path/to/file
```

### Clipboard Access

- Check clipboard: `osascript -e 'clipboard info'` (macOS) or `xclip -selection clipboard -o` (Linux)
- Text content: `osascript -e 'the clipboard as text'` (macOS) or `xclip -selection clipboard -o` (Linux)
- Image content: Use `image-content-analyzer` agent

### Blob Repo (idvorkin/blob)

Images for blog posts live in `~/rare_gits/blob/blog/`. Same fork workflow as the main repo:

```bash
cd ~/rare_gits/blob
git add blog/image.webp && git commit -m "Add image"
git push fork master
gh pr create --repo idvorkin/blob --title "Add image"
```

### Background Removal

```bash
uvx --from "rembg[cpu,cli]" rembg i input.webp output.png
cwebp -q 85 output.png -o output.webp  # convert back to webp
```
