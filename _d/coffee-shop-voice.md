---
layout: post
title: "Voice Calls in a Coffee Shop: Two Problems, Not One"
permalink: /coffee-shop-voice
tags:
  - ai
  - how igor chops
---

I talk to my agents on a [voice call](/creating-at-the-speed-of-thought#two-channels-at-once), but in a coffee shop [I can't use voice](/how-igor-chops#the-coffee-shop). It's really two problems: the noise, and the other people. They need different fixes.

<!-- TODO before publishing: move this picture to the blob repo, and set imagefeatureblob to it. -->

<img src="/images/draft/mic-clip.jpg" alt="Igor in rainbow glasses with a red 3D printed clip on the arm, holding a small white microphone beside the cheek" style="float:right;width:45%;max-width:320px;margin:0 0 1em 1em;border-radius:4px;" />

{% include ai-slop.html percent="90" %}

## The two problems

**The noise.** The grinder, the music, the clatter of cups. My words get buried, and the AI mishears me.

**The other people.** Say somebody at the next table says "yeah, do it", and the AI thinks it was me. That isn't noise. It's perfectly good speech from the wrong person, and noise removal is built to keep speech. My agent does things when I say yes, so a stranger's "yes" is worse than a garbled word.

## What I've tried: hardware

1. **A mic closer to me, on USB and not Bluetooth.** When an app opens the mic on my AirPods, they drop into Bluetooth's hands-free mode, and the noise removal eats the start of short words. My "twelve" came out as "of". You can hear it in [When AirPods eat your words](https://idvorkin-ai-tools.github.io/airpods-mic-explainer/): zero usable answers on the AirPods, and whole words from a USB mic.
2. **A lapel mic clipped to my shirt.** [Much better](/ai-cockpit#the-mic-matters-more-than-i-thought), but even that's not good enough. It still picks up other people.
3. **A mic clipped to my glasses.** So I 3D printed a clip that moves the mic up from my shirt to beside my face. The closer it is, the louder I am next to everybody else. It's tight, but that's fine, and it fits surprisingly well. I've only tried the fit at home. The coffee shop is next.

Here's the design: the longest arm should put the mic 5.5 cm from my mouth. In the picture of me it's still hanging by my ear, so I need to turn it forward.

<img src="/images/draft/mic-clip-design.webp" alt="Drawing of the mic clip on glasses from the side and the front: an arm from the temple to beside the mouth, turning in steps of 15 degrees, with the mic 5.5 cm from the mouth on the longest arm" style="max-width:100%;width:420px;height:auto;border-radius:4px;" />

I'm a little obsessed with this, so I built [Audio Debugger](https://github.com/idvorkin/audio-debugger) to record all my mics at once and score them:

<img src="/images/draft/mic-compare.webp" alt="Audio Debugger comparing four mics recorded at once: S70 on USB scores 100, the MacBook Air mic 97, AirPods 95 with 7 dropouts, and Private Mic 85 with 23, above their waveforms and spectrum" style="max-width:100%;height:auto;border-radius:4px;" />

The mic on my glasses (the S70) won with no dropouts. My AirPods were the loudest over the noise, but they dropped bits of speech and lose everything above 12 kHz. This was at home, with nobody else talking, so it says nothing yet about problem two.

<!-- TODO(igor): After a coffee shop call with the clip: did it work? -->

## What I've tried: software

Private Mic is a Mac app I'm building. Other apps see it as a normal microphone, but it tries to pass on only my voice. I've tried two ways, and counted the words a speech recognizer got in real rooms with other people talking:

| How it knows it's me                            | My words heard | Other people's words heard |
| ----------------------------------------------- | -------------- | -------------------------- |
| **Two mics:** I'm louder in the one near me     | 175 → 161      | 99 → 16, when I'm quiet    |
| **My voice:** a small model that knows my voice | 163 → 156      | 45 of 188 left             |

_Without the filter → with it, or what was left. They're different recordings, so don't compare the rows._

- **What worked:** most of the other people are gone.
- **What didn't:** some still get through, mostly when they talk over me. With two mics, 53 of 100 words did. And both ways cost me some of my own words.

Knowing who's talking is [a guess with error bars](https://idvorkin-ai-tools.github.io/voice-fingerprint-field-map/), so I don't expect a filter alone to do it. The clip should make its job easier, because I stand out more. I haven't tried the two together yet.

Not tried in a coffee shop yet: a mute button, and having the AI ask again before anything big.
