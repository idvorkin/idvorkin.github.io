# Search

Search runs entirely in the reader's browser against static files. There is no
search service, no API key, and no quota.

## The two engines

| Engine                                              | Job                  | Size on the wire                                  |
| --------------------------------------------------- | -------------------- | ------------------------------------------------- |
| [Pagefind](https://pagefind.app)                    | Full text            | ~200-300KB on first search, ~3KB per result after |
| [MiniSearch](https://github.com/lucaong/minisearch) | Typo-tolerant titles | 14KB lib chunk + 9KB index, lazy                  |

**Why two.** Pagefind shards its index into ~70 chunks and fetches only the ones
a query needs — that is what makes full-text search affordable client side (a
monolithic index of this blog is 1.6MB gzipped). But its typo tolerance is poor:
`"ketlebell"` returns a handful of badly-ranked unrelated pages rather than
nothing, which is worse than no result because it looks like it worked.

MiniSearch fuzzy-matches a title-only index to fix that. It only rescues typos on
words that appear in a _title_ — `"meditaton"` still misses, because no post
title contains "meditation".

Results merge in `searchBlog()`, Pagefind first, deduped by URL.

**A single nonsense word still returns results.** Pagefind progressively
shortens the _last_ query word until something matches (search-as-you-type), so
`"xyzabc123nonsense"` degrades to `"xyz"` and matches pages containing "XYZ".
There is no supported off switch, and score thresholds can't tell these from real
matches. Don't add filtering for it: that would drop legitimate stemmed matches.
Non-final words are never shortened, so multi-word nonsense returns nothing.

## Exclusions — read this before changing them

**Excluded content is excluded at INDEX time, not query time.**

The family journal must never enter the index at all, because a client-side bug
could leak anything hidden by a query-time filter. Pagefind only indexes pages carrying
`data-pagefind-body`, and [`_includes/pagefind-attrs.html`](../_includes/pagefind-attrs.html)
decides which pages get it.

Excluded:

- `page.fj` — family journal flag on `_ig66` posts
- `page.collection == 'ig66'` — the whole family journal collection
- `tags: family-journal`
- `page.search_exclude: true` — per-page opt-out in frontmatter
- `site.search.exclude_permalinks` in `_config.yml` — currently `/changelog`,
  `/positive-mitzvahs`, `/negative-mitzvahs`

`scripts/verify-search-index.sh` asserts this holds and runs in CI on every
deploy. A Liquid typo in `pagefind-attrs.html` would otherwise silently start
indexing every family journal entry with no other visible symptom.

## Building the index

```bash
just build-search       # Zola build of _site/ + back-links + index  (~15s)
just build-search-only  # index only, when _site/ is already current  (~3s)
```

Both write the index to `_site/pagefind/`, as CI does. The live preview
(`just serve`) indexes its own first build into its overlay directory
(`~/.cache/zola-port/preview-<port>/overlay/pagefind/`), which is copied over
every rebuild, so search works in the preview without a separate step.

The preview's index goes stale as you edit content — restart `just serve` to
refresh it; for `_site/`, re-run `just build-search-only`. If the index is
missing, search falls back to titles only rather than erroring.

## Deploy

`.github/workflows/pages.yml` builds the JS bundle, builds the site with Zola
(`zola/build.sh`), runs Pagefind against `_site/`, verifies the exclusions, and
deploys via GitHub Actions (Settings → Pages → Source is **"GitHub Actions"**).

The index is built fresh on every deploy and ships only in the Pages artifact.
Never commit it: a `pagefind/` directory in the checkout is local build output,
and gitignored.

## Code

- [`src/search.ts`](../src/search.ts) — both engines, merge, rendering
- [`search-titles.json`](../search-titles.json) — Liquid template generating the title index
- [`_includes/pagefind-attrs.html`](../_includes/pagefind-attrs.html) — index-time exclusions
- [`scripts/verify-search-index.sh`](../scripts/verify-search-index.sh) — CI guard
- `index.md` — homepage search UI
- `_includes/site-menu.html` — nav autocomplete

The autocomplete UI is `@algolia/autocomplete-js`. That is only the widget; it does
not talk to Algolia's service.

## Escape hatches

To keep one page out of search, add to its frontmatter:

```yaml
search_exclude: true
```

To check what is actually indexed:

```bash
just build-search
./scripts/verify-search-index.sh
```
