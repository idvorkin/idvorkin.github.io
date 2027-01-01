---
layout: post
title: "Voice Calls in a Coffee Shop: Two Problems, Not One"
permalink: /coffee-shop-voice
tags:
  - ai
  - how igor chops
---

I talk to my agents on a [voice call](/creating-at-the-speed-of-thought#two-channels-at-once), but in a coffee shop [I can't use voice](/how-igor-chops#the-coffee-shop). It's really two problems: the noise, and the other people. They need different fixes.

<!-- TODO(igor): What happened the last time you tried a call in a coffee shop? One real story goes here. -->

{% include ai-slop.html percent="90" %}

## Problem 1: The noise

The grinder, the music, the clatter of cups. My words get buried, and the AI mishears me.

This is the easier one. Get the mic [closer to my mouth](/ai-cockpit#the-mic-matters-more-than-i-thought), so I'm loud and the room isn't. [When AirPods eat your words](https://idvorkin-ai-tools.github.io/airpods-mic-explainer/) lets you hear how much the mic matters.

## Problem 2: The other people

Say somebody at the next table says "yeah, do it", and the AI thinks it was me.

That isn't noise. It's perfectly good speech, from the wrong person, and noise removal is built to keep speech. My agent does things when I say yes, so a stranger's "yes" is worse than a garbled word.

The AI has to know who's talking, not just what was said. Computers can [tell voices apart](https://idvorkin-ai-tools.github.io/voice-fingerprint-field-map/), but it's a guess with error bars, and short words like "yes" are the hardest.

## What might help

- **A mic on my glasses.** I 3D printed a clip that holds the mic near my mouth. It's tight, but that's fine, and it fits surprisingly well. I've only tried the fit at home, so the coffee shop is next. It should help with both: I get louder, and everyone else gets quieter.
- **A filter that only keeps my voice.** I'm building one for my Mac. In a loud room it took out most of the other people's words, but not all, and it cost a few of mine. Someone talking over me still gets through.
- **A mute button.** Not tested in a coffee shop yet. If the mic is only open when I'm talking, the next table can't say yes for me.
- **Ask me again before anything big.** Not tested there either. Have the AI name what it's about to do, and don't take a bare "yes" for it.

<!-- TODO(igor): Add a photo of the clip on your glasses. -->
<!-- TODO(igor): After a coffee shop call with the clip: did it work? -->
