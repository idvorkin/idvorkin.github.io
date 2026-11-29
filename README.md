# Igor's Enabling Environment and Evergreen notes

<!--
This README showcases my blog at https://idvork.in
Badges below show the status of tests and integrations for this repository.
-->

[![Vitest](https://github.com/idvorkin/idvorkin.github.io/actions/workflows/vitest.yml/badge.svg)](https://github.com/idvorkin/idvorkin.github.io/actions/workflows/vitest.yml)
[![Vitest Tests](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/idvorkin/idvorkin.github.io/test-results/test-results/vitest/badge-count.json)](https://htmlpreview.github.io/?https://raw.githubusercontent.com/idvorkin/idvorkin.github.io/test-results/test-results/vitest/test-verbose-output.html)
[![Vitest Coverage](https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/idvorkin/idvorkin.github.io/test-results/test-results/vitest/badge-coverage.json)](https://htmlpreview.github.io/?https://raw.githubusercontent.com/idvorkin/idvorkin.github.io/test-results/test-results/vitest/coverage/index.html)

This [blog](https://idvork.in) contains my [evergreen notes](https://notes.andymatuschak.org/z4SDCZQeRo4xFEQ8H4qrSqd68ucpgE6LU155C), and an [enabling environment](https://notes.andymatuschak.org/z3DaBP4vN1dutjUgrk3jbEeNxScccvDCxDgXe) to interact with them. These are currently intermingled, but

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc GFM -->

- [Build and preview](#build-and-preview)
- [Key user features](#key-user-features)
    - [Permalink](#permalink)
    - [Table of Contents](#table-of-contents)
    - [Back Links](#back-links)
    - [Search](#search)
    - [No broken links](#no-broken-links)
    - [Select a Random Page](#select-a-random-page)
    - [Keyboard features](#keyboard-features)
    - [Comments](#comments)
- [Key authoring features](#key-authoring-features)
    - [Author: Markdown based editing and version control](#author-markdown-based-editing-and-version-control)
    - [Author: Permalinks](#author-permalinks)
    - [Author: Table of Contents](#author-table-of-contents)
    - [Author: Back Links](#author-back-links)
    - [Author: Search](#author-search)
    - [Author: No broken links](#author-no-broken-links)
    - [Author: Keyboard shortcuts](#author-keyboard-shortcuts)
- [Technical Wizardry](#technical-wizardry)
    - [Typescript - Reduce the easy Javascript Errors](#typescript---reduce-the-easy-javascript-errors)
    - [Cypress - E2E and Unit Testing](#cypress---e2e-and-unit-testing)
    - [Vitest - Unit Testing](#vitest---unit-testing)
    - [Useful scripts](#useful-scripts)
    - [Re-writing from scratch](#re-writing-from-scratch)
    - [Compilation workflow](#compilation-workflow)
- [Legacy Jekyll build (rollback only)](#legacy-jekyll-build-rollback-only)
    - [Jekyll setup](#jekyll-setup)
    - [Jekyll downloading instead of rendering page](#jekyll-downloading-instead-of-rendering-page)

<!-- vim-markdown-toc -->
<!-- prettier-ignore-end -->

## Build and preview

The site is built and deployed by [Zola](https://www.getzola.org) from Jekyll-style sources: posts, includes and layouts are written as they always were, and a shim renders them (see [zola/README.md](zola/README.md) and [zola/DESIGN.md](zola/DESIGN.md)).

```bash
just setup       # once: pinned Zola, uv, the shim's deps, node_modules, commit hooks
just serve       # preview on :4000 with rebuild-on-save
just zola-build  # _site/ and _site/back-links.json, exactly as the Pages workflow builds it
just build       # zola-build, plus a ./back-links.json copy
```

The Pages workflow (`.github/workflows/pages.yml`) runs the same build. Jekyll is kept only for the rollback and for comparing renders; see [Legacy Jekyll build](#legacy-jekyll-build-rollback-only).

## Key user features

### Permalink

### Table of Contents

### Back Links

### Search

### No broken links

- A script validates no broken links keeping everything nice

### Select a Random Page

- Click the monkey on this page!

### Keyboard features

- ? - See help while in a post
- t - Toggle ToC

### Comments

Not yet implemented, however a few things I tried that I disliked:

- Disquis
- Gitter
- hackmd

Something that seems good (for developers), is direct linking to the page on GitHub master so you can comment. However this [isn't supported](https://github.com/isaacs/github/issues/284)

## Key authoring features

### Author: Markdown based editing and version control

Markdown files in Jekyll's layout (`_d/`, `_posts/`, Liquid includes and layouts), built by Zola and version-controlled in git.

### Author: Permalinks

Standard markdown feature

### Author: Table of Contents

### Author: Back Links

### Author: Search

Runs locally in the browser — no search service, no API key, no quota. See
[docs/search.md](docs/search.md).

- [Pagefind](https://pagefind.app) for full text, sharded so a query only fetches
  the index chunks it needs
- [MiniSearch](https://github.com/lucaong/minisearch) over a ~9KB title-only
  index for typo tolerance
- `just build-search` - Build the index into `_site/pagefind/`

### Author: No broken links

I use a [python script](https://github.com/idvorkin/LinqPadSnippets/blob/master/python/linkchecker.py)

    ~/gits/linqpadsnippets/python(master⚡) » ./checklinks.sh

### Author: Keyboard shortcuts

## Technical Wizardry

This blog also serves as a home to let me experiment with fun tech. Here's some of it:

### Typescript - Reduce the easy Javascript Errors

### Cypress - E2E and Unit Testing

Cypress is used for end-to-end testing and some unit testing. The tests are located in the `cypress/e2e` directory.

### Vitest - Unit Testing

Vitest is used for unit testing TypeScript code. The tests are located in the `src/__tests__` directory.

To run the tests:

```bash
# Run all tests
just js-test

# Run tests with verbose text output
just js-test-verbose-txt

# Run tests with coverage
just js-test-coverage

# Run tests with HTML report
just js-test-html
```

> **Note:** All test results from CI runs are published to the `test-results` branch. This includes HTML reports, coverage data, and the verbose text output. The badges above link directly to these results, making it easy to access detailed test information without having to re-run the tests locally.

### Useful scripts

- js.sh - Legacy Jekyll dev server; the everyday preview is `just serve`
- prettier - Opinionated consistent formatting, auto run on git commit
- vim-toc-generator - Auto generate TOCs, auto run on save
- checklinks.sh- Check for [broken links](https://github.com/idvorkin/LinqPadSnippets/blob/master/python/checklinks.sh) - Runs manually from other repo

### Re-writing from scratch

See some of my notes at [https://github.com/idvorkin/idvorkin.github.io/blob/master/_td/hack-web.md]

### Compilation workflow

It's pretty complicated, rendered with [excalidraw](/tools#excalidraw). The drawing predates the Zola build; [zola/DESIGN.md](zola/DESIGN.md) describes the current pipeline.

![Build workflow](/images/build-workflow.png)

## Legacy Jekyll build (rollback only)

The live site does not use Jekyll. It is kept only for the Jekyll-only recipes (`jekyll-build`, `jekyll-serve-legacy`, `zola-parity`) and the rollback workflow (`.github/workflows/pages-jekyll.yml`, run by hand). AGENTS.md covers the Ruby 4 shim those recipes need.

### Jekyll setup

What a PITA

```bash
# at runtime
export LD_LIBRARY_PATH=/home/linuxbrew/.linuxbrew/lib

# at compile time
brew install rbenv libffi
brew link libffi

export RUBY_CONFIGURE_OPTS="--with-openssl-dir=$(brew --prefix openssl@1.1)"                                                                                                                                             1 ↵
rbenv install  2.7.3
```

### Jekyll downloading instead of rendering page

- Symptom: Visiting pages triggers a file download instead of rendering HTML.
- Likely cause: A stray root-level file without an extension (e.g., `1`) with YAML front matter causes incorrect content-type handling. See the cleanup in this commit: [Remove junk file causing downloads](https://github.com/idvorkin/idvorkin.github.io/commit/65e940e2cfa83ab0e6fd084380bfc3ee094138f5).
- Fix:
  - Remove any root-level files without proper extensions (`.md`, `.html`) or misplaced pages. Keep content under `_posts`, `_d`, etc.
  - Clear Jekyll build artifacts, then let the running server rebuild:
    ```bash
    rm -rf _site .jekyll-cache .sass-cache
    ```
  - Reload `http://localhost:4000` after the rebuild completes.
