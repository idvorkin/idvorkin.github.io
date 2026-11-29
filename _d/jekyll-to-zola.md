---
layout: post
title: "Jekyll to Zola: Was It Worth It?"
permalink: /jekyll-to-zola
ai_default_image: true
tags:
  - ai
  - building at the speed of thought
  - tools
---

Every agent session that works on this blog runs its own preview server, and with lots of Jekyll sessions that was a lot of RAM. So in one evening, agents moved the blog from Jekyll to Zola, after 12 years. I thought there might be other wins as well. That was mostly false. Was it worth it?

{% include ai-slop.html percent="80" %}

<!-- TODO(Igor): the 80% above is the agent's guess at the AI share. Set your own number. -->

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Why: RAM](#why-ram)
- [How: a shim and a gate](#how-a-shim-and-a-gate)
  - [The shim](#the-shim)
  - [The gate](#the-gate)
- [What I got: half the RAM](#what-i-got-half-the-ram)
- [What I didn't get](#what-i-didnt-get)
- [Was it worth it?](#was-it-worth-it)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Why: RAM

I run many agents on this blog at once. Each works in its own worktree and serves its own preview, so I can read the page before I merge. Each of those previews was a Jekyll server, idle most of the time and holding about 290 MB.

I expected more than RAM. Jekyll felt heavy: gems, a Ruby compatibility patch, and a full build plus a back-links pass before a new worktree could preview. I asked about incremental builds.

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
<figcaption><small><em>Pages matching the Jekyll build, out of 500, over two passes of fixes.</em></small></figcaption>
</figure>

It ended at 1,623 of 1,647 files. The other 24 went on a checked-in list, each with its reason:

- **6** hold the same entries in a different order (feed, sitemap, search).
- **1** looks identical in a screenshot.
- **17** were my decision. On those pages Jekyll was the broken one, showing a stray `</div>` or a link nested inside a TOC link. Zola rendered what I meant, so I kept Zola's. A follow-up fixed the stray markup in the posts themselves ([PR #1147](https://github.com/idvorkin/idvorkin.github.io/pull/1147)).

Phone-width screenshots of the live site against a Zola mirror backed up the diff. The old Jekyll build is still there as a workflow I can run by hand.

## What I got: half the RAM

Measured on my dev VM at the cutover commit, while other agents kept the box busy, so the times are rough.

| Measured                           | Jekyll | Zola   |
| ---------------------------------- | ------ | ------ |
| Preview server RAM, idle           | 290 MB | 124 MB |
| Full build, peak RAM               | 300 MB | 189 MB |
| Full build, time                   | 7.1 s  | 9.6 s  |
| Rebuild after saving a post        | 2.0 s  | 1.8 s  |
| Fresh worktree to a served preview | 23 s   | 19 s   |
| Disk a previewed worktree adds     | 440 MB | 583 MB |

<figure style="margin:1.5em auto;max-width:520px;">
<svg viewBox="0 0 480 76" role="img" aria-labelledby="zola-ram-title zola-ram-desc" style="display:block;width:100%;height:auto;">
<title id="zola-ram-title">Idle RAM per preview server</title>
<desc id="zola-ram-desc">Two bars. An idle Jekyll preview server held 290 MB. An idle Zola preview server holds 124 MB.</desc>
<rect x="60" y="10" width="290" height="20" fill="rgba(128,128,128,.55)"/>
<rect x="60" y="46" width="124" height="20" fill="rgba(52,168,83,.65)"/>
<g fill="currentColor" font-size="13">
<text x="0" y="25">Jekyll</text>
<text x="0" y="61">Zola</text>
<text x="356" y="25" font-weight="600">290 MB</text>
<text x="190" y="61" font-weight="600">124 MB</text>
</g>
</svg>
<figcaption><small><em>Idle RAM per preview server, measured at the cutover on 2026-11-24.</em></small></figcaption>
</figure>

That is 166 MB less per server, and it adds up by the session. A snapshot from the VM as I write this, 2026-11-29: five previews are in use and hold 704 MB between them, about 140 MB each. Five idle Jekyll servers at 290 MB would be 1,450 MB. Another five old previews are still up and hold 65 MB in total.

## What I didn't get

- **Speed**: on night one the full build got slower. The shim is Python and took 8.5 of the 9.6 s; Zola itself needs 0.3 s. The edit loop was a tie with `jekyll serve --incremental`, a new worktree was only 4 s quicker, and deploys took about the same time.
- **Disk**: worse. Zola's build cache sits outside the worktree.
- **Anything for readers**: same pages, same search.

Then agents tuned it. The next morning four PRs went after the slow parts, through the same gate: every step writes all 1,647 files byte-identical to before.

| PR                                                                | Change                          | Before → after                                            |
| ----------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------- |
| [#1151](https://github.com/idvorkin/idvorkin.github.io/pull/1151) | Fix the Playwright tests        | 15 failed → 178 passed, 3 skipped                         |
| [#1152](https://github.com/idvorkin/idvorkin.github.io/pull/1152) | Convert on 4 workers, hot spots | Full build 7.8 → 2.5 s                                    |
| [#1153](https://github.com/idvorkin/idvorkin.github.io/pull/1153) | Back-links in Rust              | That step 2.3 → 0.38 s (closed; the code landed in #1154) |
| [#1154](https://github.com/idvorkin/idvorkin.github.io/pull/1154) | kramdown fixes in Rust          | Full build 3.78 → 2.67 s; one-post edit 0.96 → 0.93 s     |

Each PR measured against its own starting point, so the rows aren't one series. A full build, back-links and Pagefind included, is now about 2.7 s. Saving one post still takes about 0.9 s.

One miss: the gate reported false differences on a branch with an open PR, because Jekyll embeds the dev server's branch info and Zola doesn't. It cost a scare.

## Was it worth it?

I'm not sure it was.

I went in for RAM and thought there might be other wins as well. That was mostly false. What I did get: RAM usage cut about in half. When I have lots of sessions, that, I guess, is valuable.

<!-- TODO(Igor): is the RAM a real constraint? Did the VM run out or swap with many Jekyll previews, or did it just look like a lot? One sentence here. -->

And I'm not sure the question matters:

> "Was it actually worth it? I'm not sure it was, but when everything's cheap and it's cheap experiments, I don't know that it matters, and you shouldn't worry about the implementation details."

That's what I said when I asked for this post. Which generator builds my blog is an implementation detail. I write Markdown, a page comes out, and the gate says it's the same page.

What I haven't worked out:

- **What does "worth it" mean** when the cost was one evening of agent time?
- **What did it really cost?** The review? My attention? The risk to a blog I've kept for 12 years?
- **Is cheap enough?** I've written that cheap [isn't free](/ai-journal#the-230-week-when-cheap-coding-isnt), and that free [doesn't save you from the wrong problem](/ai-journal#free-doesnt-save-you-from-the-wrong-problem). Was RAM the right problem?

<!--
TODO(Igor): the verdict is yours. The agent drafted questions and no answers. Things it could not say for you:
- Would you do it again, knowing RAM was the only win?
- How much of your evening did it take, and did the gate make the risk feel small?
- Does "it doesn't matter" hold up, or is it a way to skip the question?
-->
