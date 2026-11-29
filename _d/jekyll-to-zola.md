---
layout: post
title: "Jekyll to Zola: Was It Worth It?"
permalink: /jekyll-to-zola
ai_default_image: true
tags:
  - ai
  - tools
---

This blog ran on Jekyll for 12 years. In one evening, agents moved it to Zola, and the port did not edit a single post. Was it worth it? I'm not sure it was. I'm also not sure that matters.

{% include ai-slop.html percent="80" %}

<!-- TODO(Igor): the 80% above is the agent's guess at the AI share. Set your own number. -->

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Why](#why)
- [How: a shim and a gate](#how-a-shim-and-a-gate)
  - [The shim](#the-shim)
  - [The gate](#the-gate)
- [What I got on night one](#what-i-got-on-night-one)
- [Round 2, the next morning](#round-2-the-next-morning)
- [Was it worth it?](#was-it-worth-it)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Why

I asked about incremental builds. Jekyll felt heavy: gems, a Ruby compatibility patch, and a full build plus a back-links pass before a new worktree could preview.

The first Zola port came back with 8 of 500 pages matching the live site. I said "Zola looks borked".

## How: a shim and a gate

It took one evening of agent work ([PR #1146](https://github.com/idvorkin/idvorkin.github.io/pull/1146)). My part was deciding what to do where Jekyll itself was wrong.

### The shim

Nothing was ported. My posts and Jekyll's own Liquid templates run unchanged. A shim copies kramdown's quirks, like list looseness and header-less tables, so Zola's Markdown renders them the way Jekyll did. The rule when a page renders differently: fix the shim, never the post.

### The gate

I didn't read the shim. I trust it because of the gate: build both sites from the same commit, drop what a browser can't see (whitespace, attribute order), and diff every file.

<figure style="margin:1.5em auto;max-width:520px;">
<svg viewBox="0 0 480 112" role="img" aria-labelledby="zola-gate-title zola-gate-desc" style="display:block;width:100%;height:auto;">
<title id="zola-gate-title">Pages matching the Jekyll build</title>
<desc id="zola-gate-desc">Three bars out of 500 pages. The first port matched 8 pages, the first pass of fixes 418, and the second pass 481.</desc>
<g fill="none" stroke="currentColor" stroke-width="1" opacity="0.3">
<rect x="100" y="10" width="300" height="20"/>
<rect x="100" y="46" width="300" height="20"/>
<rect x="100" y="82" width="300" height="20"/>
</g>
<g fill="rgba(52,168,83,.65)">
<rect x="100" y="10" width="4.8" height="20"/>
<rect x="100" y="46" width="250.8" height="20"/>
<rect x="100" y="82" width="288.6" height="20"/>
</g>
<g fill="currentColor" font-size="13">
<text x="0" y="25">First port</text>
<text x="0" y="61">Pass 1</text>
<text x="0" y="97">Pass 2</text>
<text x="408" y="25" font-weight="600">8</text>
<text x="408" y="61" font-weight="600">418</text>
<text x="408" y="97" font-weight="600">481</text>
</g>
</svg>
<figcaption><small><em>Pages matching the Jekyll build, out of 500, on the night of 2026-11-24.</em></small></figcaption>
</figure>

It ended at 1,623 of 1,647 files. The other 24 went on a checked-in list, each with its reason:

- **6** hold the same entries in a different order (feed, sitemap, search).
- **1** looks identical in a screenshot.
- **17** were my decision. On those pages Jekyll was the broken one, showing a stray `</div>` or a link nested inside a TOC link. Zola rendered what I meant, so I kept Zola's. A follow-up fixed the stray markup in the posts themselves ([PR #1147](https://github.com/idvorkin/idvorkin.github.io/pull/1147)).

Phone-width screenshots of the live site against a Zola mirror backed up the diff. The old Jekyll build is still there as a workflow I can run by hand.

## What I got on night one

I measured on my dev VM at the cutover commit, while other agents kept the box busy, so the times are rough.

| Measured                           | Jekyll | Zola   |
| ---------------------------------- | ------ | ------ |
| Full build, time                   | 7.1 s  | 9.6 s  |
| Full build, peak RAM               | 300 MB | 189 MB |
| Rebuild after saving a post        | 2.0 s  | 1.8 s  |
| Preview server RAM, idle           | 290 MB | 124 MB |
| Fresh worktree to a served preview | 23 s   | 19 s   |
| Disk a previewed worktree adds     | 440 MB | 583 MB |

- **Better**: RAM. The preview server used less than half.
- **Worse**: the full build. The shim is Python and took 8.5 of the 9.6 s; Zola itself needs 0.3 s. Disk too, because Zola's build cache sits outside the worktree.
- **A tie**: the edit loop against `jekyll serve --incremental`, a new worktree (4 s quicker), and deploys.
- **The same**: what readers get. Same pages, same search.

So I swapped the engine under a 12-year-old blog and, that night, the build was slower.

## Round 2, the next morning

Agents went after the slow parts. Each PR measured against its own starting point, so the rows don't add up into one series.

| PR                                                                | Change                          | Before → after                                                                                | Status                                 |
| ----------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------- |
| [#1151](https://github.com/idvorkin/idvorkin.github.io/pull/1151) | Fix the Playwright tests        | 15 failed → 178 passed, 3 skipped, over three full runs                                       | Merged                                 |
| [#1152](https://github.com/idvorkin/idvorkin.github.io/pull/1152) | Convert on 4 workers, hot spots | Full build 7.8 → 2.5 s; with back-links and Pagefind 12.9 → 6.8 s; include edit 8 → under 3 s | Merged                                 |
| [#1153](https://github.com/idvorkin/idvorkin.github.io/pull/1153) | Back-links in Rust              | That step 2.3 → 0.38 s; full build 11.8 → 9.0 s on a busy VM                                  | Closed; its code reached main in #1154 |
| [#1154](https://github.com/idvorkin/idvorkin.github.io/pull/1154) | kramdown fixes in Rust          | Full build 3.78 → 2.67 s; include edit 2.35 → 1.63 s; one-post edit 0.96 → 0.93 s             | Merged                                 |

<figure style="margin:1.5em auto;max-width:520px;">
<svg viewBox="0 0 480 112" role="img" aria-labelledby="zola-build-title zola-build-desc" style="display:block;width:100%;height:auto;">
<title id="zola-build-title">Full build time</title>
<desc id="zola-build-desc">Three bars. Jekyll on night one took 7.1 seconds. Zola on night one took 9.6 seconds, of which 8.5 seconds was the Python shim. Zola after round 2 takes about 2.7 seconds.</desc>
<rect x="140" y="10" width="213" height="20" fill="rgba(128,128,128,.55)"/>
<rect x="140" y="46" width="288" height="20" fill="rgba(52,168,83,.65)"/>
<rect x="140" y="46" width="255" height="20" fill="rgba(244,160,0,.75)"/>
<rect x="140" y="82" width="81" height="20" fill="rgba(52,168,83,.65)"/>
<g fill="currentColor" font-size="13">
<text x="0" y="25">Jekyll, night one</text>
<text x="0" y="61">Zola, night one</text>
<text x="0" y="97">Zola, after round 2</text>
<text x="359" y="25" font-weight="600">7.1 s</text>
<text x="434" y="61" font-weight="600">9.6 s</text>
<text x="227" y="97" font-weight="600">about 2.7 s</text>
<text x="147" y="61" font-size="12">Python shim, 8.5 s</text>
</g>
</svg>
<figcaption><small><em>Full build on my dev VM, 2026-11-24 and 11-25. The runs were on different days and loads, and Jekyll's 7.1 s left out back-links and Pagefind, which the 2.7 s includes.</em></small></figcaption>
</figure>

- **Where the time went**: `/weeks` re-parsed 50k dates, smart quotes were rescanned, and regexes were compiled per line. About half the back-links gain was calling git differently, not Rust. Liquid stayed in Python: matching it byte for byte would mean rewriting the engine to save about 0.25 s.
- **Same gate**: every step writes all 1,647 files byte-identical to before, with a Python fallback. The tests came back without touching site code or loosening an assertion. The failures were pages that changed on purpose, two test bugs and eight flaky waits.
- **What's left**: the time is spread evenly. Convert, back-links, Pagefind and finish take 0.4 to 0.9 s each. Saving one post still takes about 0.9 s, because it re-renders listings and feeds and rewrites every page. Caching those is next, not more porting.
- **A miss**: the gate reported false differences on a branch with an open PR, because Jekyll embeds the dev server's branch info and Zola doesn't. It cost a scare. The gate should ignore that line.

## Was it worth it?

I'm not sure it was.

Readers got nothing: same pages, same search. I got a preview server that uses less than half the RAM and, after round 2, a full build about 3x faster. The thing I do most is save one post and look at it, and that was a tie on night one.

<!-- TODO(Igor): does writing feel any different day to day since the move? One sentence here if so. -->

Here's what I said when I asked for this post:

> Was it actually worth it? I'm not sure it was, but when everything's cheap and it's cheap experiments, I don't know that it matters, and you shouldn't worry about the implementation details.

Which generator builds my blog is an implementation detail. I write Markdown, a page comes out, and the gate says it's the same page. When a port costs weeks of my own evenings, "was it worth it?" gets answered before starting. This one cost an evening of agent time, so I'm asking afterwards.

What I haven't worked out:

- **What does "worth it" mean when the cost was one evening of agent time?** The old math was hours in against benefit out. The hours weren't mine.
- **What did it really cost?** Not the typing. My attention that evening, the review, a judgment call on 17 pages, a round 2, and the risk of breaking a blog I've kept for 12 years. The gate took most of the risk, and it still gave me one scare.
- **Is cheap enough?** I've argued against myself here before. Cheap [isn't free](/ai-journal#the-230-week-when-cheap-coding-isnt), and free [doesn't save you from the wrong problem](/ai-journal#free-doesnt-save-you-from-the-wrong-problem). Was the Jekyll build even a problem worth an evening?
- **If it doesn't matter, why am I measuring it?** [Code is cattle, not pets](/ai-journal#code-as-cattle-not-pets), and I still made a table.

<!-- TODO(Igor): the verdict is yours. Would you do it again? Does "it doesn't matter" hold up, or is it a way to skip the question? Answer here or leave the questions open. -->
