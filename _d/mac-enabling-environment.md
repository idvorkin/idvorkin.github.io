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

Building at the speed of thought makes us rethink everything. I say something, the AI does it, I look, and I say the next thing. Every bit of friction in that loop slows me down, so how do I minimize my input friction?

Start with the word _this_. When I tell a friend "this looks wrong", they look where I'm looking, so they know what I mean. _This_ is a pointing word: it only works if you can see what I'm pointing at. My AI can't, so I end up explaining which page, which line and which window. So I set up my Mac to see what I see. Now I say "this", and I just talk.

{% include ai-slop.html percent="90" %}
{% include still-iterating.html %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [What sees](#what-sees)
- [What acts](#what-acts)
- [How I signal](#how-i-signal)
- [How I share](#how-i-share)
- [Related tools](#related-tools)
- [Setting it up](#setting-it-up)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

How I tell the computer what I want keeps climbing. I used to do everything myself, and I had to be precise. Each step up, I say less and it understands more.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 320" role="img" aria-labelledby="mjs-t mjs-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="mjs-t">How I tell the computer what I want: each step up, I say less</title>
<desc id="mjs-d">A staircase climbing over time from explicit to implicit. First I ran it myself and gave every command. Then I wrote the code, every line. Then I prompted it with the task. Then I talked to it about the idea. At the top I point at it and just say this. A dashed arrow leads from the top back to the bottom: sometimes I still run it myself.</desc>
<rect x="-10" y="-10" width="380" height="320" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="mjs-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker><marker id="mjs-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#9a6a00"/></marker></defs>
<text x="14" y="16" font-size="11.5" fill="#9a6a00">Sometimes I still go down</text><text x="14" y="31" font-size="11.5" fill="#9a6a00">and run it myself</text>
<path d="M290 50 C170 40 62 70 57 176" fill="none" stroke="#9a6a00" stroke-width="1.8" stroke-dasharray="5 4" marker-end="url(#mjs-a)"/>
<rect x="24" y="214" width="66" height="56" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="57" y="194" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">Run it</text><text x="57" y="208" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">myself</text><text x="57" y="244" font-size="11" fill="#6b6a65" text-anchor="middle">every</text><text x="57" y="258" font-size="11" fill="#6b6a65" text-anchor="middle">command</text>
<rect x="90" y="180" width="66" height="90" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="123" y="160" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">Write</text><text x="123" y="174" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">the code</text><text x="123" y="244" font-size="11" fill="#6b6a65" text-anchor="middle">every</text><text x="123" y="258" font-size="11" fill="#6b6a65" text-anchor="middle">line</text>
<rect x="156" y="146" width="66" height="124" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="189" y="126" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">Prompt</text><text x="189" y="140" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">it</text><text x="189" y="244" font-size="11" fill="#6b6a65" text-anchor="middle">the</text><text x="189" y="258" font-size="11" fill="#6b6a65" text-anchor="middle">task</text>
<rect x="222" y="112" width="66" height="158" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="255" y="92" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">Talk</text><text x="255" y="106" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">to it</text><text x="255" y="244" font-size="11" fill="#6b6a65" text-anchor="middle">the</text><text x="255" y="258" font-size="11" fill="#6b6a65" text-anchor="middle">idea</text>
<rect x="288" y="78" width="66" height="192" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="321" y="58" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">Point</text><text x="321" y="72" font-size="12.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">at it</text><text x="321" y="244" font-size="11" fill="#6b6a65" text-anchor="middle">just</text><text x="321" y="258" font-size="11" fill="#6b6a65" text-anchor="middle">“this”</text>
<path d="M24 280 L354 280" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#mjs-g)"/>
<text x="24" y="297" font-size="11.5" fill="#6b6a65">explicit</text><text x="189" y="297" font-size="11.5" fill="#6b6a65" text-anchor="middle">over time</text><text x="354" y="297" font-size="11.5" fill="#6b6a65" text-anchor="end">implicit</text>
</svg>
</figure>

Three groups of tools get me up there. Some see what's going on, some act for me, and some are how I signal: the buttons, mics and messages I use on purpose.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 494" role="img" aria-labelledby="mjt-t mjt-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="mjt-t">My Mac enabling environment: what sees, what acts and how I signal</title>
<desc id="mjt-d">I sit in the middle of three groups of tools. What sees: Live Control, which is still being built, Hand Control and Tab Helper. What acts: Hand Control, Alfred, yabai, the browser bridge, and me by hand. How I signal: talk buttons, microphones, Hand Control, the larry command and calls. What sees sends Larry and the coding agents the page, my selection and the screen. My signals send them my words. Larry hands work to the coding agents, and they reach back through the browser bridge to read and click pages. Below, on their own: IgSnap, for sharing with people, and two related tools, Usage Analytics, my feedback loop, and Context Grabber, for my day.</desc>
<rect x="-10" y="-10" width="380" height="494" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="mjt-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker><marker id="mjt-p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#7a4fa8"/></marker><marker id="mjt-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#9a6a00"/></marker><marker id="mjt-o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#1f7a55"/></marker></defs>
<rect x="4" y="6" width="112" height="93" rx="8" fill="#f3ecfa" stroke="#7a4fa8" stroke-width="1.5"/><text x="14" y="26" font-size="13" fill="#7a4fa8" font-weight="650">Sees</text>
<rect x="9" y="34" width="102" height="18" rx="5" fill="none" stroke="#7a4fa8" stroke-dasharray="4 3"/>
<text x="14" y="47" font-size="11.5" fill="#1d1d1b">Live Control</text>
<text x="14" y="68" font-size="11.5" fill="#1d1d1b">Hand Control</text>
<text x="14" y="89" font-size="11.5" fill="#1d1d1b">Tab Helper</text>
<rect x="244" y="6" width="112" height="135" rx="8" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/><text x="254" y="26" font-size="13" fill="#9a6a00" font-weight="650">Acts</text>
<text x="254" y="47" font-size="11.5" fill="#1d1d1b">Hand Control</text>
<text x="254" y="68" font-size="11.5" fill="#1d1d1b">Alfred</text>
<text x="254" y="89" font-size="11.5" fill="#1d1d1b">yabai</text>
<text x="254" y="110" font-size="11.5" fill="#1d1d1b">Browser bridge</text>
<text x="254" y="131" font-size="11.5" fill="#1d1d1b">Me, by hand</text>
<rect x="138" y="6" width="84" height="50" rx="25" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="2"/><text x="180" y="28" font-size="14" fill="#1d1d1b" font-weight="650" text-anchor="middle">Me</text><text x="180" y="44" font-size="11" fill="#6b6a65" text-anchor="middle">just talking</text>
<path d="M138 31 L119 31" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<path d="M222 31 L241 31" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<path d="M180 56 L180 87" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<rect x="124" y="90" width="112" height="135" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="134" y="110" font-size="13" fill="#1f7a55" font-weight="650">Signals</text>
<text x="134" y="131" font-size="11.5" fill="#1d1d1b">Talk buttons</text>
<text x="134" y="152" font-size="11.5" fill="#1d1d1b">Microphones</text>
<text x="134" y="173" font-size="11.5" fill="#1d1d1b">Hand Control</text>
<text x="134" y="194" font-size="11.5" fill="#1d1d1b">larry command</text>
<text x="134" y="215" font-size="11.5" fill="#1d1d1b">Calls</text>
<path d="M22 99 L22 278" fill="none" stroke="#7a4fa8" stroke-width="1.8" marker-end="url(#mjt-p)"/>
<text x="31" y="176" font-size="11" fill="#7a4fa8">the page,</text>
<text x="31" y="191" font-size="11" fill="#7a4fa8">my selection,</text>
<text x="31" y="206" font-size="11" fill="#7a4fa8">the screen</text>
<path d="M180 225 L180 278" fill="none" stroke="#1f7a55" stroke-width="1.8" marker-end="url(#mjt-o)"/>
<text x="188" y="255" font-size="11" fill="#1f7a55">my words</text>
<rect x="4" y="281" width="352" height="82" rx="8" fill="#ffffff" stroke="#6b6a65" stroke-width="1.5"/><text x="14" y="299" font-size="11" fill="#6b6a65">Who gets it</text>
<rect x="14" y="309" width="134" height="44" rx="8" fill="#1d1d1b"/><text x="24" y="328" font-size="13" fill="#fbfaf7" font-weight="650">Larry</text><text x="24" y="344" font-size="11" fill="#d9d5ca">coach, chief of staff</text>
<rect x="212" y="309" width="134" height="44" rx="8" fill="#1d1d1b"/><text x="222" y="328" font-size="13" fill="#fbfaf7" font-weight="650">Coding agents</text><text x="222" y="344" font-size="11" fill="#d9d5ca">build and check</text>
<path d="M148 333 L209 333" fill="none" stroke="#6b6a65" stroke-width="1.8" marker-end="url(#mjt-g)"/>
<text x="178" y="326" font-size="11" fill="#6b6a65" text-anchor="middle">work</text>
<path d="M326 309 L326 144" fill="none" stroke="#9a6a00" stroke-width="1.8" marker-end="url(#mjt-a)"/>
<text x="318" y="181" font-size="11" fill="#9a6a00" text-anchor="end">they read</text>
<text x="318" y="196" font-size="11" fill="#9a6a00" text-anchor="end">and click</text>
<text x="318" y="211" font-size="11" fill="#9a6a00" text-anchor="end">my pages</text>
<rect x="4" y="377" width="112" height="64" rx="8" fill="#ffffff" stroke="#6b6a65" stroke-width="1.5"/><text x="14" y="396" font-size="13" fill="#1d1d1b" font-weight="650">Shares</text><text x="14" y="414" font-size="11.5" fill="#1d1d1b">IgSnap</text><text x="14" y="430" font-size="11" fill="#6b6a65">with people</text>
<rect x="124" y="377" width="232" height="64" rx="8" fill="#ffffff" stroke="#6b6a65" stroke-width="1.5"/><text x="134" y="396" font-size="13" fill="#1d1d1b" font-weight="650">Related</text><text x="134" y="414" font-size="11.5" fill="#1d1d1b">Usage Analytics<tspan fill="#6b6a65">: feedback loop</tspan></text><text x="134" y="430" font-size="11.5" fill="#1d1d1b">Context Grabber<tspan fill="#6b6a65">: my day</tspan></text>
<rect x="4" y="453" width="26" height="14" rx="4" fill="none" stroke="#7a4fa8" stroke-dasharray="4 3"/>
<text x="38" y="464" font-size="11" fill="#6b6a65">still being built</text>
</svg>
</figure>

Here's one move, start to finish. I press a talk button and start talking. If I'm in a text field, the words land there. If I'm not, [the script behind the button](https://github.com/idvorkin/settings/blob/06cce5759b31fec5f6248305e6a31ab74f93839c/mac/wispr_hands_free.py) opens a small box for them and notes what's in front of me: the page if I'm in Edge, a screenshot of the window if I'm anywhere else. Send, and Larry gets both.

## What sees

- **Live Control** is still being built. When I turn it on, an agent I'm talking to will know what "this" is: the app, the page, my selection and the text on screen. A private window will give only the app's name, and password fields and password apps nothing.
- **Hand Control** sees my hands through the camera. For now it also reads the screen, until Live Control is ready.
- **[Browser Tab Helper](https://github.com/idvorkin/browser-tab-helper)** is my Edge extension. It tells other tools on the Mac which page is in front and what I've selected there. When "this" is a line on a web page, I select it and talk, which is how I [edit this blog](/blog-editing-workflow).

## What acts

- **Hand Control** again: it presses the keys and picks the windows.
- **[Alfred](/osx#alfred---the-everything-launcherdoer)** runs my commands when my hands are on the keys: take a screenshot, find a window, send this page to Larry.
- **[yabai](/osx#yabai---tiling-with-sweaters)** tiles the windows, and numbers them when I ask, so I can jump to window 3 instead of hunting for it.
- **[The browser bridge](https://github.com/idvorkin/browser-tab-helper#the-bridge-local-tools-drive-the-browser)** is the one the agents use. It lets them read a page, click and type in the browser I already have open. It's off unless I need it, because while it runs, any program on the Mac can drive my browser.
- **Me, by hand.** Sometimes I still go down a step and run things myself.

## How I signal

This is the part I'm least sure of, so it changes the most. My latest idea is a call where the AI can see: I just talk, and it sees my screen, almost like sharing your screen on a call. That's how this page got its new opening. On a voice call, Claude Code read the paragraph I'd selected off my screen and saved my changes as comments.

- **Talk buttons** start and stop [Wispr Flow](/ai-cockpit#voice-input---the-primary-interface), which types what I say. At the desk it's [a side key on my RK-S70 keyboard](/keyboard#what-my-side-keys-do); on the couch it's [a ring](/ai-cockpit#a-button-for-the-voice). Most of my prompts to the coding agents are spoken this way.
- **Microphones** matter as much as the button. My SmallRig S70 (a mic, no relation to the keyboard) has [s70-cli](https://github.com/idvorkin/s70-cli) to set its noise reduction and gain. When the words come out wrong, [Audio Debugger](https://github.com/idvorkin/audio-debugger) shows me the sound and plays the last 20 seconds back.
- **Hand Control** is a talk button without a button, for when I'm not at the keyboard. With one hand in a fist, a pinch on the other starts dictation, presses Return or presses Escape, and holding up fingers picks a window by its number. [The gesture map](https://github.com/idvorkin/settings/blob/06cce5759b31fec5f6248305e6a31ab74f93839c/config/hand-control/control.txt) is a text file.
- **The `larry` command** sends Larry a message from a terminal or a script. Alfred uses it underneath, and the coding agents use it to ask Larry something. If Larry can't be reached, the message waits and goes later.
- **Calls** are for going back and forth, like [practicing a language](/ai-journal#are-you-using-llms-to-their-full-potential). I can call Larry from Context Grabber.

## How I share

- **[IgSnap](https://github.com/idvorkin/igsnap)** is for showing other people. It takes a screenshot of a window or a region and lets me draw on it, for when an arrow is easier than a description.

## Related tools

- **[Usage Analytics](https://github.com/idvorkin/usage-analytics)** (a private repo, so the link only works for me) is my feedback loop. It records which app and page I'm in over time, so I can see whether I'm as efficient as I can be.
- **[Context Grabber](/side-quests#context-grabber)** is my iPhone app for what a Mac can't see, like sleep, workouts and where I've been.

## Setting it up

[One script](https://github.com/idvorkin/settings/blob/06cce5759b31fec5f6248305e6a31ab74f93839c/py/install_repos.py) clones these tools onto a new Mac and installs the Mac ones. The rest of the Mac is in [Igor's OSX Tools](/osx).

The idea underneath is an [enabling environment](/enable), a place that makes good work easier. Why sending less by hand matters so much to me is in [Building at the speed of thought](/building-at-the-speed-of-thought#picking-up-context).
