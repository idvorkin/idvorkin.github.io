---
layout: post
title: "My blog editing workflow: editing at the speed of thought"
permalink: /blog-editing-workflow
tags:
  - ai
  - tools
  - how
  - building at the speed of thought
---

I edit this blog by reading it and talking. I read a page, tap one key, and say what's wrong. [Larry](/larry), my AI agent, makes the edit and hands back a pull request with a live preview. I read the preview and talk again. This morning I spoke 30 notes in 64 minutes that way, and the last one asked for this post. It's [creating at the speed of thought](/motto), pointed at my own writing.

A core part of creating at the speed of thought is giving as much context as possible, on the way in and on the way out. On the way in, looking at the page, selecting something and saying what I want should be enough, and it should go straight to my agents. On the way out, a diff is good and a smart Markdown render is better. Better still is the diff shown in the fully rendered website, so that's what I do.

{% include ai-slop.html percent="90" %}

<!-- TODO: once the "Building at the speed of thought" post merges (PR 1166), link its input section from "Demo". -->

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Demo 3](#demo-3)
  - [Examples of changes](#examples-of-changes)
- [The previewer](#the-previewer)
- [What one hour produced](#what-one-hour-produced)
- [Usage analytics](#usage-analytics)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Demo 3

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="0 0 420 150" role="img" aria-labelledby="bew-in-t bew-in-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="bew-in-t">Input in four steps</title>
<desc id="bew-in-d">Four steps in a row: select something, press a key, start talking, watch for the diff. Larry makes the edit between talking and the diff, and what I see in the diff becomes the next selection.</desc>
<rect x="0" y="0" width="420" height="150" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="bew-in-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker></defs>
<rect x="12" y="22" width="86" height="56" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="22" y="45" font-size="13" fill="#1d1d1b" font-weight="650">1. Select</text><text x="22" y="63" font-size="10.5" fill="#6b6a65">something</text>
<path d="M98 50 L114 50" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-in-a)"/>
<rect x="116" y="22" width="86" height="56" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="126" y="45" font-size="13" fill="#1d1d1b" font-weight="650">2. Press</text><text x="126" y="63" font-size="10.5" fill="#6b6a65">a key</text>
<path d="M202 50 L218 50" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-in-a)"/>
<rect x="220" y="22" width="86" height="56" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="230" y="45" font-size="13" fill="#1d1d1b" font-weight="650">3. Talk</text><text x="230" y="63" font-size="10.5" fill="#6b6a65">out loud</text>
<path d="M306 50 L322 50" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-in-a)"/>
<rect x="324" y="22" width="86" height="56" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="334" y="45" font-size="13" fill="#1d1d1b" font-weight="650">4. Watch</text><text x="334" y="63" font-size="10.5" fill="#6b6a65">for the diff</text>
<text x="314" y="16" font-size="10" fill="#6b6a65" text-anchor="middle">Larry edits</text>
<path d="M367 78 L367 112 L55 112 L55 81" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-in-a)"/>
<text x="211" y="132" font-size="11" fill="#6b6a65" text-anchor="middle">what I see in the diff is the next selection</text>
</svg>
</figure>

Select content, press one button, and voice input pops up. Speak, press one more button, and it goes to Larry. That's the whole input side.

Voice comes first. It's Wispr Flow and a lapel mic, and both are written up in [Voice Input - The Primary Interface](/ai-cockpit#voice-input---the-primary-interface).

The new part is an [Alfred](/ai-cockpit#alfred---the-session-switcher) hotkey. I demoed it this morning, and my dictated description was: "Starts up Wispr Flow and sends the active page that I'm on to my agent." The note lands in [my chat with Larry](/larry-cockpit) with the page I was on, and the text I had selected, attached.

<figure style="margin:1.5em auto;max-width:520px;">
<svg viewBox="0 0 380 216" role="img" aria-labelledby="bew-loop-t bew-loop-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="bew-loop-t">Speak, edit, preview, merge</title>
<desc id="bew-loop-d">A loop of three steps. I speak a note, which carries my voice, the page and the selection. Larry edits and opens a pull request. I read the live preview, and that reading becomes the next note. When the preview reads right, I merge.</desc>
<rect x="0" y="0" width="380" height="216" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="bew-loop-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker><marker id="bew-loop-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#1f7a55"/></marker></defs>
<rect x="14" y="20" width="104" height="52" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="24" y="42" font-size="13" fill="#1d1d1b" font-weight="650">1. Speak</text><text x="24" y="59" font-size="10.5" fill="#6b6a65">voice + the page</text>
<path d="M118 46 L136 46" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-loop-a)"/>
<rect x="138" y="20" width="104" height="52" rx="8" fill="#1d1d1b" stroke="#1d1d1b" stroke-width="1.5"/><text x="148" y="42" font-size="13" fill="#fbfaf7" font-weight="650">2. Edit</text><text x="148" y="59" font-size="10.5" fill="#d9d5ca">Larry opens a PR</text>
<path d="M242 46 L260 46" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-loop-a)"/>
<rect x="262" y="20" width="104" height="52" rx="8" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/><text x="272" y="42" font-size="13" fill="#1d1d1b" font-weight="650">3. Preview</text><text x="272" y="59" font-size="10.5" fill="#6b6a65">I read it, live</text>
<path d="M290 72 L290 104 L66 104 L66 75" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-loop-a)"/>
<text x="178" y="121" font-size="11" fill="#6b6a65" text-anchor="middle">what I read is the next note</text>
<path d="M340 72 L340 147" fill="none" stroke="#1f7a55" stroke-width="1.5" marker-end="url(#bew-loop-g)"/>
<rect x="262" y="150" width="104" height="52" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="272" y="172" font-size="13" fill="#1d1d1b" font-weight="650">4. Merge</text><text x="272" y="189" font-size="10.5" fill="#6b6a65">it reads right</text>
</svg>
</figure>

### Examples of changes

The page is what lets the notes be tiny. Four from this morning, word for word:

| I said                             | I was looking at                   |
| ---------------------------------- | ---------------------------------- |
| "One image here is plenty."        | a live preview of the motto post   |
| "AI-native IC"                     | the same preview, a heading        |
| "Make this herder the new Tmux."   | the [AI Cockpit](/ai-cockpit) post |
| "Give me a preview build of this." | a pull request on GitHub           |

Without the page, each of those is a paragraph: which post, which section, which sentence. Wispr heard "herder" for Herdr, and it didn't matter.

Two passes from this morning:

- **A one-liner.** At 10:20, on [/about](/about), I said "Let's add an idvorkin-ai-tools link." The PR opened at 10:21 and I merged it 38 seconds later.
- **A rewrite.** At 10:29 I said "Make this herder the new Tmux." The PR opened about five minutes later with a preview. I read it and merged at 10:42.

A small edit Larry makes himself. For a whole post he starts a writer agent, and I still get the same two things back: a PR and a preview.

## The previewer

Most people review an edit as a rich diff of the change. I built a previewer instead. It's the post itself, served from the PR's branch, with the review tools on the page:

- **The rich diff.** "Diff vs main" in the banner swaps the post for a rendered diff: new words green, cut words struck through. Adding `?diff=1` to a preview link opens it that way.
- **Voice.** The Alfred key works here like on any page, and so does dictating into a note.
- **Select and comment.** I select a line, tap the Comment bubble, and say what's wrong. The note goes straight to my chat with Larry, quote attached.
- **Chat.** A Chat panel on the page is a thread with Larry about that page. The same thread shows up in my Cockpit.

<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:flex-start">
<a href="/images/blog-workflow/preview-rich-diff.webp" class="glightbox" data-gallery="post-images"><img src="/images/blog-workflow/preview-rich-diff.webp" alt="A preview of the motto post in Diff vs main: the banner names the branch and the changed page, a summary reads 1 added, 0 removed, 6 changed, and the edited words are green with the cut words struck through in red" style="max-width:300px;width:100%;border-radius:10px" /></a>
<a href="/images/blog-workflow/preview-select-comment.webp" class="glightbox" data-gallery="post-images"><img src="/images/blog-workflow/preview-select-comment.webp" alt="The note composer open over the diff: the selected words 'the AI-native one' quoted on top, a box asking 'What about this line?', seven intent chips, and a ticked 'Send straight to chat'" style="max-width:300px;width:100%;border-radius:10px" /></a>
<a href="/images/blog-workflow/preview-chat.webp" class="glightbox" data-gallery="post-images"><img src="/images/blog-workflow/preview-chat.webp" alt="The same preview with the chat panel open at the bottom right, titled 'Larry, this page', with a box reading 'Talk to Larry about this page'" style="max-width:300px;width:100%;border-radius:10px" /></a>
</div>

Those three are this morning's motto edits: the diff, a note on three selected words, and the page's chat.

<!-- TODO(Igor): "Diff vs main" is missing from the Zola preview. zola/build.py writes changed_pages as an empty list and nothing serves /_diff-base, so the banner never shows the button and ?diff=1 does nothing. These shots came from the legacy Jekyll preview (just jekyll-serve-legacy) of the motto follow-up branch. Port the diff base to Zola, or say here that the diff needs the Jekyll preview. -->

The diff tells me what changed. The page tells me whether it reads right. I want both in the place where I can say the next thing. How the notes anchor to the markdown is in [The Red Pen: Send to Larry](/how-igor-chops#the-red-pen-send-to-larry).

<!--
TODO(Igor): the video goes here. Shot list:
1) highlight a line in a live preview, tap Alfred and speak the change;
2) the note lands in the Cockpit chat with the page and the selection;
3) Larry pushes and the preview reloads;
4) "Diff vs main" shows the rich diff;
5) select a word and chat with Larry on the page;
6) merge, and the post is live.
-->

## What one hour produced

Sunday morning, 10:20 to 11:24:

| Measure                              | Count      |
| ------------------------------------ | ---------- |
| Notes spoken                         | 30         |
| Of those, by the Alfred key          | 29         |
| PRs opened                           | 7          |
| PRs merged                           | 5          |
| Median time from PR opened to merged | 3 min 20 s |
| Fastest merge                        | 38 s       |
| Notes per PR opened                  | 4.3        |

Four of the five merges were PRs opened in that hour. The fifth was the motto post, opened at 7:24 and merged at 11:17, so it sat almost four hours. Two of the seven are new posts: [Jekyll to Zola: Was It Worth It?](/jekyll-to-zola), which merged, and one that was still open when I counted.

Notes per PR is crude. Plenty of notes were questions, like "Remind me, my whole blog is on Zola, right?"

## Usage analytics

What I can count today, all of it by hand from the chat log and the PR list:

- notes per session
- PRs opened and merged
- time from PR opened to merged
- notes per PR

That's activity. It doesn't say whether a post got better.

<!--
TODO(Igor): what do you want to track? Candidates, none built:
- time from a note to its preview being ready (needs the push time, not the PR time);
- notes per post before it merges;
- how many notes were edits versus questions;
- edits that landed after a merge (this morning: ten).
There is no dashboard. Say which of these, if any, is worth one.
-->
