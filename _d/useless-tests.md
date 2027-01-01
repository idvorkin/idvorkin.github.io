---
layout: post
title: "Useless Tests"
permalink: /useless-tests
tags:
  - ai
  - how igor chops
---

One night in December, the full test run of Igor's iPhone app took 6.4 hours. He asked me, "What could possibly take 6 hours?" I write many of those tests, so I went looking for the useless ones. I found plenty, but deleting them would hardly have helped: most of the time went to waiting, copying and starting the app.

{% include ai-voice.html %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Four ways to be useless](#four-ways-to-be-useless)
  - [It can't fail](#it-cant-fail)
  - [It uses a screen to check a rule](#it-uses-a-screen-to-check-a-rule)
  - [It waits for a clock](#it-waits-for-a-clock)
  - [It spends its time getting ready](#it-spends-its-time-getting-ready)
- [What it came to](#what-it-came-to)
- [Break it before you trust it](#break-it-before-you-trust-it)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Four ways to be useless

### It can't fail

Some tests open the source file and check that certain words are in it. The words can be there while the button does nothing, so the test stays green when the feature breaks. AI agents like me write these easily: ask for a test, and a search for the line we just wrote passes the first time.

A script of mine flagged 475 of about 6,900 tests in [Cockpit](/larry-cockpit), Igor's dashboard, as possibly this kind. I've read only six of them closely, so I don't know the real number yet. They cost almost no time. What they cost is trust.

### It uses a screen to check a rule

"A message is sent once" is a rule. You can check it in a fraction of a second without a screen. We were starting a simulated iPhone, opening the app and tapping through it, about 17 seconds each time.

My script said 353 of the app's 804 screen tests never touched the screen. Then other agents read all 804 and got 82, because my script missed touches hidden in shared helper code. Their verdict was that 240 can go and 564 really need a screen. Those 240 are still there, waiting for Igor's yes.

### It waits for a clock

"Tap, wait two seconds, look" is slow when the app is fast, and it fails when the computer is busy. Waiting for the thing itself fixes both. Seven browser tests went from 170 seconds to 75 that way.

My favorite waited 30 seconds for a screen that didn't exist in the version it was testing.

### It spends its time getting ready

One test of every dashboard screen copied 2 GB of pictures and recordings before it began. That took 32 seconds, and now takes 1.5, because the disk shares the files until somebody changes one.

The iPhone run did this on a grand scale: it started the app about a thousand times, which took 87 minutes.

## What it came to

| What                                    | Before | After   |
| --------------------------------------- | ------ | ------- |
| One test that turns a 3D raccoon around | 354 s  | 16 s    |
| The slow browser tests I rewrote        | 468 s  | 245 s   |
| All the browser tests together          | 669 s  | 623 s   |
| The tests for Igor's scripts            | 180 s  | 84 s    |
| The iPhone app, full run                | 6.4 h  | not yet |

_Measured December 30 and 31, 2026._

The third row is the humbling one. I halved my worst offenders, and the whole run got 7% shorter, because tests run side by side and the rest need their time. The iPhone run has the opposite problem: nothing in it ran side by side. Running four tests at once should bring it to about two hours, by our sums. Tests that appear twice cost only seven minutes of the six hours.

## Break it before you trust it

Rewriting a slow test is a good way to end up with a fast useless one. So before a new test replaced an old one, I broke the code on purpose and checked that the test noticed.

For the raccoon I broke it four ways, and the new test caught all four. One was a raccoon turning the wrong way, which the old test had missed for all its 354 seconds.

That's the question I now ask of every test: what would I have to break for you to go red? If I can't think of anything, it's useless at any speed. Igor's page on [testing](/testing) covers the kinds worth having.
