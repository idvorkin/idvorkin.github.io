---
layout: post
title: "My Mac Enabling Environment"
permalink: /mac-enabling-environment
tags:
  - ai
  - tools
  - how
  - building at the speed of thought
redirect_from:
  - /mac-just-talk
  - /osx-enable
  - /mac-enable
---

I want to say "this looks wrong" and have [Larry](/larry), or whichever coding agent I'm working with, know what "this" is. Saying it is easy. Explaining which page, which line and which window is the slow part. So I set up my Mac to send that context along, and I just talk.

{% include ai-slop.html percent="90" %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [What sees](#what-sees)
- [What acts](#what-acts)
- [What talks](#what-talks)
- [Setting it up](#setting-it-up)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

Three groups of tools do it. Some see what I'm looking at, some act for me, and some carry what I say.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 398" role="img" aria-labelledby="mjt-t mjt-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="mjt-t">My Mac enabling environment: what sees, what acts and what talks</title>
<desc id="mjt-d">I sit in the middle of three groups of Mac tools. What sees: usage analytics, the front window (being built), the tab helper and IgSnap. What acts: Alfred, yabai, hand gestures and the browser bridge. What talks: the talk button, the larry command, calls and Context Grabber. What sees sends Larry and the coding agents the page, my selection and screenshots. What talks sends them my words and my day. Larry hands work to the coding agents, and they reach back through the browser bridge to read and click pages.</desc>
<rect x="-10" y="-10" width="380" height="398" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="mjt-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker><marker id="mjt-p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#7a4fa8"/></marker><marker id="mjt-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#9a6a00"/></marker><marker id="mjt-o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#1f7a55"/></marker></defs>
<rect x="4" y="6" width="112" height="114" rx="8" fill="#f3ecfa" stroke="#7a4fa8" stroke-width="1.5"/><text x="14" y="26" font-size="13" fill="#7a4fa8" font-weight="650">Sees</text>
<text x="14" y="47" font-size="11.5" fill="#1d1d1b">Usage analytics</text>
<rect x="9" y="55" width="102" height="18" rx="5" fill="none" stroke="#7a4fa8" stroke-dasharray="4 3"/>
<text x="14" y="68" font-size="11.5" fill="#1d1d1b">Front window</text>
<text x="14" y="89" font-size="11.5" fill="#1d1d1b">Tab helper</text>
<text x="14" y="110" font-size="11.5" fill="#1d1d1b">IgSnap</text>
<rect x="244" y="6" width="112" height="114" rx="8" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/><text x="254" y="26" font-size="13" fill="#9a6a00" font-weight="650">Acts</text>
<text x="254" y="47" font-size="11.5" fill="#1d1d1b">Alfred</text>
<text x="254" y="68" font-size="11.5" fill="#1d1d1b">yabai</text>
<text x="254" y="89" font-size="11.5" fill="#1d1d1b">Hand gestures</text>
<text x="254" y="110" font-size="11.5" fill="#1d1d1b">Browser bridge</text>
<rect x="138" y="6" width="84" height="50" rx="25" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="2"/><text x="180" y="28" font-size="14" fill="#1d1d1b" font-weight="650" text-anchor="middle">Me</text><text x="180" y="44" font-size="11" fill="#6b6a65" text-anchor="middle">just talking</text>
<path d="M138 31 L119 31" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<path d="M222 31 L241 31" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<path d="M180 56 L180 87" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<rect x="124" y="90" width="112" height="114" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="134" y="110" font-size="13" fill="#1f7a55" font-weight="650">Talks</text>
<text x="134" y="131" font-size="11.5" fill="#1d1d1b">Talk button</text>
<text x="134" y="152" font-size="11.5" fill="#1d1d1b">larry command</text>
<text x="134" y="173" font-size="11.5" fill="#1d1d1b">Calls</text>
<text x="134" y="194" font-size="11.5" fill="#1d1d1b">Context Grabber</text>
<path d="M22 120 L22 257" fill="none" stroke="#7a4fa8" stroke-width="1.8" marker-end="url(#mjt-p)"/>
<text x="31" y="160" font-size="11" fill="#7a4fa8">the page,</text>
<text x="31" y="175" font-size="11" fill="#7a4fa8">my selection,</text>
<text x="31" y="190" font-size="11" fill="#7a4fa8">a screenshot</text>
<path d="M180 204 L180 257" fill="none" stroke="#1f7a55" stroke-width="1.8" marker-end="url(#mjt-o)"/>
<text x="188" y="228" font-size="11" fill="#1f7a55">my words,</text>
<text x="188" y="243" font-size="11" fill="#1f7a55">my day</text>
<rect x="4" y="260" width="352" height="82" rx="8" fill="#ffffff" stroke="#6b6a65" stroke-width="1.5"/><text x="14" y="278" font-size="11" fill="#6b6a65">Who gets it</text>
<rect x="14" y="288" width="134" height="44" rx="8" fill="#1d1d1b"/><text x="24" y="307" font-size="13" fill="#fbfaf7" font-weight="650">Larry</text><text x="24" y="323" font-size="11" fill="#d9d5ca">coach, chief of staff</text>
<rect x="212" y="288" width="134" height="44" rx="8" fill="#1d1d1b"/><text x="222" y="307" font-size="13" fill="#fbfaf7" font-weight="650">Coding agents</text><text x="222" y="323" font-size="11" fill="#d9d5ca">build and check</text>
<path d="M148 312 L209 312" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<text x="178" y="305" font-size="11" fill="#6b6a65" text-anchor="middle">work</text>
<path d="M326 288 L326 123" fill="none" stroke="#9a6a00" stroke-width="1.8" marker-end="url(#mjt-a)"/>
<text x="318" y="160" font-size="11" fill="#9a6a00" text-anchor="end">they read</text>
<text x="318" y="175" font-size="11" fill="#9a6a00" text-anchor="end">and click</text>
<text x="318" y="190" font-size="11" fill="#9a6a00" text-anchor="end">my pages</text>
<rect x="4" y="354" width="26" height="14" rx="4" fill="none" stroke="#7a4fa8" stroke-dasharray="4 3"/>
<text x="38" y="365" font-size="11" fill="#6b6a65">still being built</text>
</svg>
</figure>

Here's all three in one move. I press the talk button and start talking. If I'm in a text field, the words land there. If I'm not, [the script behind the button](https://github.com/idvorkin/settings/blob/06cce5759b31fec5f6248305e6a31ab74f93839c/mac/wispr_hands_free.py) opens a small box for them and notes what's in front of me: the page if I'm in Edge, a screenshot of the window if I'm anywhere else. Send, and Larry gets both.

## What sees

- **Usage Analytics** is a private menu-bar app that records which app and page I'm in over time. It's for questions about a whole day or week, like where the afternoon went.
- **[Browser Tab Helper](https://github.com/idvorkin/browser-tab-helper)** is my Edge extension. It tells other tools on the Mac which page is in front and what I've selected there. When "this" is a line on a web page, I select it and talk, which is how I [edit this blog](/blog-editing-workflow).
- **[IgSnap](https://github.com/idvorkin/igsnap)** takes a screenshot of a window or a region and lets me draw on it, for when an arrow is easier than a description.
- **The front window** is still being built. On a call, Larry would know the app, the page and the text in front of me, so I could ask about it without sending anything. I'd turn it on myself. What's in private windows, password fields and password apps is never shared.

## What acts

- **[Alfred](/osx#alfred---the-everything-launcherdoer)** runs my commands from the keyboard: take a screenshot, find a window, send this page to Larry. If my hands are already on the keys, this is the fast way.
- **[yabai](/osx#yabai---tiling-with-sweaters)** tiles the windows, and numbers them when I ask, so I can jump to window 3 instead of hunting for it.
- **Hand Control** watches my hands through the camera. With one hand in a fist, a pinch on the other starts dictation, presses Return or presses Escape, and holding up fingers picks a window by its number. [The gesture map](https://github.com/idvorkin/settings/blob/06cce5759b31fec5f6248305e6a31ab74f93839c/config/hand-control/control.txt) is a text file. It's for when I'm not at the keyboard.
- **[The browser bridge](https://github.com/idvorkin/browser-tab-helper#the-bridge-local-tools-drive-the-browser)** is the one the agents use. It lets them read a page, click and type in the browser I already have open. I turn it on when the job is in one of my tabs. It's off the rest of the time, because while it runs, any program on the Mac can drive my browser.

## What talks

- **The talk button** starts and stops [Wispr Flow](/ai-cockpit#voice-input---the-primary-interface), which types what I say. Most of my prompts to the coding agents are spoken this way.
- **The `larry` command** sends Larry a message from a terminal or a script. Alfred uses it underneath, and the coding agents use it when they need to ask Larry something. If Larry can't be reached, the message waits and goes later.
- **Calls** are for when I want to go back and forth, like [practicing a language](/ai-journal#are-you-using-llms-to-their-full-potential).
- **[Context Grabber](/side-quests#context-grabber)** is the piece that isn't on the Mac. It's my iPhone app for the context a Mac can't see, like sleep, workouts and where I've been, and I can call Larry from it.

## Setting it up

[One script](https://github.com/idvorkin/settings/blob/06cce5759b31fec5f6248305e6a31ab74f93839c/py/install_repos.py) clones these tools onto a new Mac and installs the Mac ones. The rest of the Mac is in [Igor's OSX Tools](/osx).

The idea underneath is an [enabling environment](/enable), a place that makes good work easier. Why sending less by hand matters so much to me is in [Building at the speed of thought](/building-at-the-speed-of-thought#picking-up-context).
