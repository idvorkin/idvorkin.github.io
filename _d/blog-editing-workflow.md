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

I edit this blog by reading it and talking. Select content, press one button, and voice input pops up. Speak, press one more button, and it goes to [Larry](/larry), my AI agent. He hands back a pull request with a live preview, and I read it and talk again.

{% include ai-slop.html percent="90" %}

## My updated workflow

<video src="https://github.com/idvorkin/blob/raw/master/blog/edit-blog-at-speed-of-thought.mp4" poster="/images/edit-blog-at-speed-of-thought-poster.webp" controls playsinline preload="metadata" width="1644" height="1080" style="display:block;width:100%;height:auto;"></video>

_Edit at the Speed of Thought: what it's like to edit my blog, in 70 seconds._

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="0 0 420 220" role="img" aria-labelledby="bew-in-t bew-in-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="bew-in-t">Select, press, talk, watch the diff, merge</title>
<desc id="bew-in-d">Four steps in a row: select something, press a key, talk, and watch for the diff. Larry makes the edit and opens a pull request between talking and the diff. What I see in the diff becomes the next selection. When the diff reads right, I merge.</desc>
<rect x="0" y="0" width="420" height="220" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="bew-in-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker><marker id="bew-in-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#1f7a55"/></marker></defs>
<rect x="12" y="26" width="86" height="56" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="22" y="49" font-size="13" fill="#1d1d1b" font-weight="650">1. Select</text><text x="22" y="67" font-size="10.5" fill="#6b6a65">something</text>
<path d="M98 54 L114 54" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-in-a)"/>
<rect x="116" y="26" width="86" height="56" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="126" y="49" font-size="13" fill="#1d1d1b" font-weight="650">2. Press</text><text x="126" y="67" font-size="10.5" fill="#6b6a65">a key</text>
<path d="M202 54 L218 54" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-in-a)"/>
<rect x="220" y="26" width="86" height="56" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="230" y="49" font-size="13" fill="#1d1d1b" font-weight="650">3. Talk</text><text x="230" y="67" font-size="10.5" fill="#6b6a65">out loud</text>
<path d="M306 54 L322 54" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-in-a)"/>
<rect x="324" y="26" width="86" height="56" rx="8" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/><text x="334" y="49" font-size="13" fill="#1d1d1b" font-weight="650">4. Watch</text><text x="334" y="67" font-size="10.5" fill="#6b6a65">for the diff</text>
<text x="314" y="18" font-size="10" fill="#6b6a65" text-anchor="middle">Larry edits, opens a PR</text>
<path d="M345 82 L345 116 L55 116 L55 85" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#bew-in-a)"/>
<text x="190" y="134" font-size="11" fill="#6b6a65" text-anchor="middle">what I see in the diff is the next selection</text>
<path d="M392 82 L392 151" fill="none" stroke="#1f7a55" stroke-width="1.5" marker-end="url(#bew-in-g)"/>
<rect x="324" y="154" width="86" height="52" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="334" y="176" font-size="13" fill="#1d1d1b" font-weight="650">5. Merge</text><text x="334" y="193" font-size="10.5" fill="#6b6a65">it reads right</text>
</svg>
</figure>

The mic and the button are in [Voice Input](/ai-cockpit#voice-input---the-primary-interface). Why the page I'm looking at counts as input is in [Building at the speed of thought](/building-at-the-speed-of-thought#picking-up-context).

## The previewer

On the way out, a diff is good and a smart Markdown render is better. Better still is the diff shown in the fully rendered website, so that's what I do. Every edit comes back as the post itself, served from the PR's branch, with the review tools on the page:

<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:flex-start;margin-bottom:1em">
<figure style="margin:0;flex:1 1 220px;max-width:300px">
<a href="/images/blog-workflow/preview-rich-diff.webp" class="glightbox" data-gallery="post-images"><img src="/images/blog-workflow/preview-rich-diff.webp" alt="A preview of the motto post in Diff vs main: the banner names the branch and the changed page, a summary reads 1 added, 0 removed, 6 changed, and the edited words are green with the cut words struck through in red" style="max-width:300px;width:100%;border-radius:10px" /></a>
<figcaption style="font-size:0.9em;margin-top:6px">The rich diff: new words green, cut words struck through. Adding <code>?diff=1</code> to a preview link opens it.</figcaption>
</figure>
<figure style="margin:0;flex:1 1 220px;max-width:300px">
<a href="/images/blog-workflow/preview-select-comment.webp" class="glightbox" data-gallery="post-images"><img src="/images/blog-workflow/preview-select-comment.webp" alt="The note composer open over the diff: the selected words 'the AI-native one' quoted on top, a box asking 'What about this line?', seven intent chips, and a ticked 'Send straight to chat'" style="max-width:300px;width:100%;border-radius:10px" /></a>
<figcaption style="font-size:0.9em;margin-top:6px">A comment: I select a line, tap Comment, and say what's wrong. Send to Larry ships the notes.</figcaption>
</figure>
<figure style="margin:0;flex:1 1 220px;max-width:300px">
<a href="/images/blog-workflow/preview-chat.webp" class="glightbox" data-gallery="post-images"><img src="/images/blog-workflow/preview-chat.webp" alt="The same preview with the chat panel open at the bottom right, titled 'Larry, this page', with a box reading 'Talk to Larry about this page'" style="max-width:300px;width:100%;border-radius:10px" /></a>
<figcaption style="font-size:0.9em;margin-top:6px">Chat: a thread with Larry about the page I'm on.</figcaption>
</figure>
</div>

Larry revises the branch and pushes, I read the new diff, and I go again. When it reads right, I merge.

<!--
TODO(Igor): what do you want to track? Candidates, none built:
- time from a note to its preview being ready (needs the push time, not the PR time);
- notes per post before it merges;
- how many notes were edits versus questions;
- edits that landed after a merge (this morning: ten).
There is no dashboard. Say which of these, if any, is worth one.
-->
