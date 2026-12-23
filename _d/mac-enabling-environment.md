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
- [How I signal](#how-i-signal)
- [Setting it up](#setting-it-up)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

Three groups of tools do it. Some see what's going on, some act for me, and some are how I signal: the buttons, mics and messages I use on purpose.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 398" role="img" aria-labelledby="mjt-t mjt-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="mjt-t">My Mac enabling environment: what sees, what acts and how I signal</title>
<desc id="mjt-d">I sit in the middle of three groups of tools. What sees: Hand Control, including the front window, which is still being built; Tab Helper; IgSnap; Usage Analytics; and Context Grabber. What acts: Hand Control again, Alfred, yabai and the browser bridge. How I signal: talk buttons, microphones, the larry command and calls. What sees sends Larry and the coding agents the page, my selection, a screenshot and my day. My signals send them my words. Larry hands work to the coding agents, and they reach back through the browser bridge to read and click pages.</desc>
<rect x="-10" y="-10" width="380" height="398" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="mjt-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker><marker id="mjt-p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#7a4fa8"/></marker><marker id="mjt-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#9a6a00"/></marker><marker id="mjt-o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#1f7a55"/></marker></defs>
<rect x="4" y="6" width="112" height="156" rx="8" fill="#f3ecfa" stroke="#7a4fa8" stroke-width="1.5"/><text x="14" y="26" font-size="13" fill="#7a4fa8" font-weight="650">Sees</text>
<text x="14" y="47" font-size="11.5" fill="#1d1d1b">Hand Control</text>
<rect x="9" y="55" width="102" height="18" rx="5" fill="none" stroke="#7a4fa8" stroke-dasharray="4 3"/>
<text x="14" y="68" font-size="11.5" fill="#1d1d1b">+ front window</text>
<text x="14" y="89" font-size="11.5" fill="#1d1d1b">Tab Helper</text>
<text x="14" y="110" font-size="11.5" fill="#1d1d1b">IgSnap</text>
<text x="14" y="131" font-size="11.5" fill="#1d1d1b">Usage Analytics</text>
<text x="14" y="152" font-size="11.5" fill="#1d1d1b">Context Grabber</text>
<rect x="244" y="6" width="112" height="114" rx="8" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/><text x="254" y="26" font-size="13" fill="#9a6a00" font-weight="650">Acts</text>
<text x="254" y="47" font-size="11.5" fill="#1d1d1b">Hand Control</text>
<text x="254" y="68" font-size="11.5" fill="#1d1d1b">Alfred</text>
<text x="254" y="89" font-size="11.5" fill="#1d1d1b">yabai</text>
<text x="254" y="110" font-size="11.5" fill="#1d1d1b">Browser bridge</text>
<rect x="138" y="6" width="84" height="50" rx="25" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="2"/><text x="180" y="28" font-size="14" fill="#1d1d1b" font-weight="650" text-anchor="middle">Me</text><text x="180" y="44" font-size="11" fill="#6b6a65" text-anchor="middle">just talking</text>
<path d="M138 31 L119 31" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<path d="M222 31 L241 31" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<path d="M180 56 L180 87" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<rect x="124" y="90" width="112" height="114" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="134" y="110" font-size="13" fill="#1f7a55" font-weight="650">Signals</text>
<text x="134" y="131" font-size="11.5" fill="#1d1d1b">Talk buttons</text>
<text x="134" y="152" font-size="11.5" fill="#1d1d1b">Microphones</text>
<text x="134" y="173" font-size="11.5" fill="#1d1d1b">larry command</text>
<text x="134" y="194" font-size="11.5" fill="#1d1d1b">Calls</text>
<path d="M22 162 L22 257" fill="none" stroke="#7a4fa8" stroke-width="1.8" marker-end="url(#mjt-p)"/>
<text x="31" y="186" font-size="11" fill="#7a4fa8">the page,</text>
<text x="31" y="201" font-size="11" fill="#7a4fa8">my selection,</text>
<text x="31" y="216" font-size="11" fill="#7a4fa8">a screenshot,</text>
<text x="31" y="231" font-size="11" fill="#7a4fa8">my day</text>
<path d="M180 204 L180 257" fill="none" stroke="#1f7a55" stroke-width="1.8" marker-end="url(#mjt-o)"/>
<text x="188" y="234" font-size="11" fill="#1f7a55">my words</text>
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

Here's one move, start to finish. I press a talk button and start talking. If I'm in a text field, the words land there. If I'm not, [the script behind the button](https://github.com/idvorkin/settings/blob/06cce5759b31fec5f6248305e6a31ab74f93839c/mac/wispr_hands_free.py) opens a small box for them and notes what's in front of me: the page if I'm in Edge, a screenshot of the window if I'm anywhere else. Send, and Larry gets both.

## What sees

- **Hand Control** sees my hands through the camera, and it's the app that will see my front window. That part is still being built: on a call, Larry would know the app, the page and the text in front of me. I'd turn it on myself, and what's in private windows, password fields and password apps is never shared.
- **[Browser Tab Helper](https://github.com/idvorkin/browser-tab-helper)** is my Edge extension. It tells other tools on the Mac which page is in front and what I've selected there. When "this" is a line on a web page, I select it and talk, which is how I [edit this blog](/blog-editing-workflow).
- **[IgSnap](https://github.com/idvorkin/igsnap)** takes a screenshot of a window or a region and lets me draw on it, for when an arrow is easier than a description.
- **[Usage Analytics](https://github.com/idvorkin/usage-analytics)** (a private repo, so the link only works for me) records which app and page I'm in over time. It's for questions about a whole day or week.
- **[Context Grabber](/side-quests#context-grabber)** is my iPhone app for what a Mac can't see, like sleep, workouts and where I've been.

## What acts

- **Hand Control** again, for when I'm not at the keyboard. With one hand in a fist, a pinch on the other starts dictation, presses Return or presses Escape, and holding up fingers picks a window by its number. [The gesture map](https://github.com/idvorkin/settings/blob/06cce5759b31fec5f6248305e6a31ab74f93839c/config/hand-control/control.txt) is a text file.
- **[Alfred](/osx#alfred---the-everything-launcherdoer)** runs my commands when my hands are on the keys: take a screenshot, find a window, send this page to Larry.
- **[yabai](/osx#yabai---tiling-with-sweaters)** tiles the windows, and numbers them when I ask, so I can jump to window 3 instead of hunting for it.
- **[The browser bridge](https://github.com/idvorkin/browser-tab-helper#the-bridge-local-tools-drive-the-browser)** is the one the agents use. It lets them read a page, click and type in the browser I already have open. It's off unless I need it, because while it runs, any program on the Mac can drive my browser.

## How I signal

- **Talk buttons** start and stop [Wispr Flow](/ai-cockpit#voice-input---the-primary-interface), which types what I say. At the desk it's [a side key on my RK-S70 keyboard](/keyboard#what-my-side-keys-do); on the couch it's [a ring](/ai-cockpit#a-button-for-the-voice). Most of my prompts to the coding agents are spoken this way.
- **Microphones** matter as much as the button. My SmallRig S70 (a mic, no relation to the keyboard) has [s70-cli](https://github.com/idvorkin/s70-cli) to set its noise reduction and gain. When the words come out wrong, [Audio Debugger](https://github.com/idvorkin/audio-debugger) shows me the sound and plays the last 20 seconds back.
- **The `larry` command** sends Larry a message from a terminal or a script. Alfred uses it underneath, and the coding agents use it to ask Larry something. If Larry can't be reached, the message waits and goes later.
- **Calls** are for going back and forth, like [practicing a language](/ai-journal#are-you-using-llms-to-their-full-potential). I can call Larry from Context Grabber.

## Setting it up

[One script](https://github.com/idvorkin/settings/blob/06cce5759b31fec5f6248305e6a31ab74f93839c/py/install_repos.py) clones these tools onto a new Mac and installs the Mac ones. The rest of the Mac is in [Igor's OSX Tools](/osx).

The idea underneath is an [enabling environment](/enable), a place that makes good work easier. Why sending less by hand matters so much to me is in [Building at the speed of thought](/building-at-the-speed-of-thought#picking-up-context).
