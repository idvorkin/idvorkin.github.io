---
layout: post
title: "Creating at the speed of thought"
permalink: /creating-at-the-speed-of-thought
redirect_from:
  - /building-at-the-speed-of-thought
tags:
  - ai
  - tools
  - creating at the speed of thought
  - how
---

I want to go from a thought to a creation with as little of me in between as possible. My agents are the middle of that path, and they're fast. The slow parts are at the ends: getting what's in my head into them, and getting what they created back into my head. So I've started treating my setup as an I/O problem.

{% include ai-slop.html percent="90" %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Fewest bytes in, fewest bytes out](#fewest-bytes-in-fewest-bytes-out)
- [Input](#input)
  - [Hardware](#hardware)
  - [Picking up context](#picking-up-context)
  - [Review surfaces for input](#review-surfaces-for-input)
- [Processing (next)](#processing-next)
- [Output](#output)
  - [Two channels at once](#two-channels-at-once)
  - [Different screens, different output](#different-screens-different-output)
  - [Right-size the attention](#right-size-the-attention)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Fewest bytes in, fewest bytes out

The key is context, on input and output. How do I get more bits and bytes in and out?

My attention is the limiter. It caps what I can say and what I can take in. Two things stretch it:

- **Reality** is what can be sensed right now: where I am, which machine is busy, what's on my screen. It arrives on its own, beside what I say.
- **History** is what's written down: past chats, task notes, old posts. Nobody pushes it. [Larry](/larry), the agent I talk to, pulls from it while he works.

The more the agent already knows, the less I have to say, and the less it has to say back. Whatever I still do by hand along the way is friction: typing, re-explaining, checking, hunting.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 366" role="img" aria-labelledby="sot-core-t sot-core-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="sot-core-t">Fewest bytes in, fewest bytes out</title>
<desc id="sot-core-d">My intent becomes bytes in. Reality, sensed now, is pushed in beside them. Both flow into creating, done by Larry and the agents, who pull written History as needed. Bytes out come back through five channels, from voice to interactive, and become understanding. My attention caps both directions, and friction (typing, re-explaining, checking, hunting) subtracts along the way.</desc>
<rect x="-10" y="-10" width="380" height="366" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="sot-core-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker><marker id="sot-core-p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#7a4fa8"/></marker><marker id="sot-core-r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#b23a2a"/></marker></defs>
<rect x="2" y="6" width="104" height="248" rx="10" fill="#fbf3dc" stroke="#9a6a00" stroke-width="2" stroke-dasharray="6 4"/>
<text x="12" y="112" font-size="13" fill="#9a6a00" font-weight="650">My</text>
<text x="12" y="128" font-size="13" fill="#9a6a00" font-weight="650">attention</text>
<text x="12" y="146" font-size="11" fill="#9a6a00">caps what goes</text>
<text x="12" y="160" font-size="11" fill="#9a6a00">in and out</text>
<rect x="6" y="14" width="92" height="44" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="16" y="33.0" font-size="13" fill="#1d1d1b" font-weight="650">Intent</text><text x="16" y="49.0" font-size="11" fill="#6b6a65">the thought</text>
<path d="M98 36 L122 36" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-core-g)"/>
<rect x="124" y="14" width="104" height="44" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="134" y="33.0" font-size="13" fill="#1d1d1b" font-weight="650">bytes in</text><text x="134" y="49.0" font-size="11" fill="#6b6a65">voice · ink · tap</text>
<rect x="244" y="14" width="110" height="44" rx="8" fill="#f3ecfa" stroke="#7a4fa8" stroke-width="1.5"/><text x="254" y="33.0" font-size="13" fill="#1d1d1b" font-weight="650">Reality</text><text x="254" y="49.0" font-size="11" fill="#6b6a65">sensed now</text>
<path d="M176 58 L176 92" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-core-g)"/>
<path d="M299 58 C299 78 236 74 236 92" fill="none" stroke="#7a4fa8" stroke-width="2" marker-end="url(#sot-core-p)"/>
<text x="290" y="82" font-size="11" fill="#7a4fa8">pushed in</text>
<rect x="124" y="94" width="140" height="62" rx="8" fill="#1d1d1b" stroke="#1d1d1b" stroke-width="1.5"/><text x="136" y="122.0" font-size="13" fill="#fbfaf7" font-weight="650">creating</text><text x="136" y="138.0" font-size="11" fill="#d9d5ca">Larry + agents</text>
<rect x="280" y="100" width="74" height="50" rx="8" fill="#f3ecfa" stroke="#7a4fa8" stroke-width="1.5" stroke-dasharray="3 2"/><text x="288" y="122.0" font-size="13" fill="#1d1d1b" font-weight="650">History</text><text x="288" y="138.0" font-size="11" fill="#6b6a65">written</text>
<path d="M280 125 L267 125" fill="none" stroke="#7a4fa8" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#sot-core-p)"/>
<text x="284" y="166" font-size="11" fill="#7a4fa8">Larry pulls</text>
<path d="M176 156 L176 200" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-core-g)"/>
<text x="184" y="184" font-size="11" fill="#1f7a55">− what I already know</text>
<rect x="124" y="202" width="104" height="44" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="134" y="221.0" font-size="13" fill="#1d1d1b" font-weight="650">bytes out</text><text x="134" y="237.0" font-size="11" fill="#6b6a65">glance · listen</text>
<path d="M124 224 L100 224" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-core-g)"/>
<rect x="6" y="202" width="92" height="44" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="14" y="221.0" font-size="13" fill="#1d1d1b" font-weight="650">I get it</text><text x="14" y="237.0" font-size="11" fill="#6b6a65">understanding</text>
<text x="136" y="262" font-size="10" fill="#6b6a65">channels: least → most attention</text>
<rect x="124" y="278" width="42" height="6" rx="2" fill="#1f7a55"/>
<text x="145" y="296" font-size="10" fill="#6b6a65" text-anchor="middle">voice</text>
<rect x="170" y="274" width="42" height="10" rx="2" fill="#1f7a55"/>
<text x="191" y="296" font-size="10" fill="#6b6a65" text-anchor="middle">glance</text>
<rect x="216" y="270" width="42" height="14" rx="2" fill="#1f7a55"/>
<text x="237" y="296" font-size="10" fill="#6b6a65" text-anchor="middle">reading</text>
<rect x="262" y="266" width="42" height="18" rx="2" fill="#1f7a55"/>
<text x="283" y="296" font-size="10" fill="#6b6a65" text-anchor="middle">HTML</text>
<rect x="308" y="262" width="42" height="22" rx="2" fill="#1f7a55"/>
<text x="329" y="296" font-size="10" fill="#6b6a65" text-anchor="middle">interact</text>
<rect x="6" y="306" width="348" height="34" rx="8" fill="#fbeeeb" stroke="#b23a2a" stroke-width="1.5" stroke-dasharray="5 4"/>
<text x="16" y="327" font-size="13" fill="#b23a2a" font-weight="650">− friction</text>
<text x="92" y="327" font-size="11" fill="#6b6a65">typing · re-explaining · checking · hunting</text>
<path d="M52 306 L52 256" fill="none" stroke="#b23a2a" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#sot-core-r)"/>
<path d="M110 306 L122 250" fill="none" stroke="#b23a2a" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#sot-core-r)"/>
</svg>
</figure>

That picture is the whole model. The rest of this post walks it in three parts: input, processing and output. Input is written up. The other two are sketches, marked as next.

I wrote about why this matters to me in [AI lets you create at the speed of thought](/ai-optimism#ai-lets-you-create-at-the-speed-of-thought), and about where the phrase came from in [my motto](/motto). The tools live in [the AI Cockpit](/ai-cockpit) and [How Igor CHOPs](/how-igor-chops).

## Input

### Hardware

Bandwidth comes in three layers, and each layer caps the one above it. A bad mic makes voice useless. An interrupted head makes the best channel useless.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 222" role="img" aria-labelledby="sot-layers-t sot-layers-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="sot-layers-t">Three layers of bandwidth</title>
<desc id="sot-layers-d">Three stacked layers. Physical hardware at the bottom caps the channel above it, and the channel caps what my attention can use at the top.</desc>
<rect x="-10" y="-10" width="380" height="222" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="sot-layers-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker></defs>
<rect x="8" y="8" width="344" height="46" rx="8" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/><text x="18" y="28.0" font-size="13" fill="#1d1d1b" font-weight="650">Psychology</text><text x="18" y="44.0" font-size="11" fill="#6b6a65">my attention: the last bottleneck</text>
<rect x="8" y="78" width="344" height="46" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="18" y="98.0" font-size="13" fill="#1d1d1b" font-weight="650">Channel</text><text x="18" y="114.0" font-size="11" fill="#6b6a65">voice beats typing; a picture beats a paragraph</text>
<rect x="8" y="148" width="344" height="46" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="18" y="168.0" font-size="13" fill="#1d1d1b" font-weight="650">Physical</text><text x="18" y="184.0" font-size="11" fill="#6b6a65">mic · screen and pen · the machines that build</text>
<path d="M180 148 L180 127" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-layers-g)"/>
<text x="190" y="141" font-size="11" fill="#6b6a65">caps</text>
<path d="M180 78 L180 57" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-layers-g)"/>
<text x="190" y="71" font-size="11" fill="#6b6a65">caps</text>
</svg>
</figure>

Hardware is the bottom layer, so I started there. Voice is the fastest way I have to get words out:

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 180" role="img" aria-labelledby="sot-rates-t sot-rates-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="sot-rates-t">Words per minute by channel</title>
<desc id="sot-rates-d">Bar chart of rough words per minute. In: handwriting about 20, typing about 40, speaking about 150. Out: listening about 150, reading about 250.</desc>
<rect x="-10" y="-10" width="380" height="180" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<text x="8" y="21" font-size="12" fill="#1d1d1b">in · handwriting</text>
<rect x="118" y="10" width="14" height="14" rx="3" fill="#2f5d8a"/>
<text x="352" y="21" font-size="11" fill="#6b6a65" text-anchor="end">~20 wpm</text>
<text x="8" y="47" font-size="12" fill="#1d1d1b">in · typing</text>
<rect x="118" y="36" width="27" height="14" rx="3" fill="#2f5d8a"/>
<text x="352" y="47" font-size="11" fill="#6b6a65" text-anchor="end">~40 wpm</text>
<text x="8" y="73" font-size="12" fill="#1d1d1b">in · speaking</text>
<rect x="118" y="62" width="102" height="14" rx="3" fill="#2f5d8a"/>
<text x="352" y="73" font-size="11" fill="#6b6a65" text-anchor="end">~150 wpm</text>
<text x="8" y="99" font-size="12" fill="#1d1d1b">out · listening</text>
<rect x="118" y="88" width="102" height="14" rx="3" fill="#1f7a55"/>
<text x="352" y="99" font-size="11" fill="#6b6a65" text-anchor="end">~150 wpm</text>
<text x="8" y="125" font-size="12" fill="#1d1d1b">out · reading</text>
<rect x="118" y="114" width="170" height="14" rx="3" fill="#1f7a55"/>
<text x="352" y="125" font-size="11" fill="#6b6a65" text-anchor="end">~250 wpm</text>
<text x="8" y="154" font-size="11" fill="#6b6a65">Rough textbook rates, not measured on me.</text>
</svg>
</figure>

The mics and buttons that make voice work for me are in [How I signal](/mac-enabling-environment#how-i-signal).

Ink is the slow channel, and I still use it. An iPad and a Pencil are how I draw, and the model in this post started as a board.

What's missing:

- **The trigger is manual.** I tap, then I say everything I want.
- **Ink, chat and output are separate turns.** I want one surface where I can write, talk and see the answer at once.

### Picking up context

The cheapest bytes are the ones I don't send. Input has two sources. I say things on purpose, and Reality arrives without me. The more the agent senses, the less I type.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 302" role="img" aria-labelledby="sot-ctx-t sot-ctx-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="sot-ctx-t">Two sources of input</title>
<desc id="sot-ctx-d">What I say on purpose comes from me. Reality comes from the world: location, machines, and time and weather exist; calendar is partial; what is on my screen exists once I turn it on. All of it flows into the agent.</desc>
<rect x="-10" y="-10" width="380" height="302" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="sot-ctx-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker><marker id="sot-ctx-p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#7a4fa8"/></marker></defs>
<text x="8" y="14" font-size="10" fill="#6b6a65" font-weight="650">FROM ME</text>
<rect x="8" y="22" width="142" height="44" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="18" y="41.0" font-size="13" fill="#1d1d1b" font-weight="650">What I say</text><text x="18" y="57.0" font-size="11" fill="#6b6a65">voice · ink · tap</text>
<text x="166" y="14" font-size="10" fill="#6b6a65" font-weight="650">FROM THE WORLD: REALITY</text>
<rect x="166" y="22" width="186" height="26" rx="6" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/>
<text x="176" y="39" font-size="12" fill="#1d1d1b" font-weight="650">location</text>
<text x="344" y="39" font-size="10" fill="#1f7a55" font-weight="650" text-anchor="end">exists</text>
<rect x="166" y="54" width="186" height="26" rx="6" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/>
<text x="176" y="71" font-size="12" fill="#1d1d1b" font-weight="650">machines</text>
<text x="344" y="71" font-size="10" fill="#1f7a55" font-weight="650" text-anchor="end">exists</text>
<rect x="166" y="86" width="186" height="26" rx="6" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/>
<text x="176" y="103" font-size="12" fill="#1d1d1b" font-weight="650">time + weather</text>
<text x="344" y="103" font-size="10" fill="#1f7a55" font-weight="650" text-anchor="end">exists</text>
<rect x="166" y="118" width="186" height="26" rx="6" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/>
<text x="176" y="135" font-size="12" fill="#1d1d1b" font-weight="650">calendar</text>
<text x="344" y="135" font-size="10" fill="#9a6a00" font-weight="650" text-anchor="end">partial</text>
<rect x="166" y="150" width="186" height="26" rx="6" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/>
<text x="176" y="167" font-size="12" fill="#1d1d1b" font-weight="650">my screen</text>
<text x="344" y="167" font-size="10" fill="#1f7a55" font-weight="650" text-anchor="end">once I turn it on</text>
<path d="M79 66 L79 232" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-ctx-g)"/>
<path d="M332 178 L332 232" fill="none" stroke="#7a4fa8" stroke-width="2" marker-end="url(#sot-ctx-p)"/>
<text x="322" y="212" font-size="11" fill="#7a4fa8" text-anchor="end">what exists is pushed in</text>
<rect x="8" y="234" width="344" height="40" rx="8" fill="#1d1d1b" stroke="#1d1d1b" stroke-width="1.5"/><text x="20" y="258.5" font-size="13" fill="#fbfaf7" font-weight="650">The agent starts with all of it</text>
</svg>
</figure>

What gets picked up today:

| Reality                         | State                     | Saves me saying         |
| ------------------------------- | ------------------------- | ----------------------- |
| Location, from my phone         | exists                    | where I am              |
| Machines: load, battery, builds | exists                    | which build box is busy |
| Time and weather                | exists                    | nothing, it's free      |
| Calendar                        | partial                   | "I have a thing at 3"   |
| What's on my screen             | exists, once I turn it on | "I'm looking at…"       |

The last row is the one I feel most. What I'm looking at is what I'm thinking about. Now [my Mac](/mac-enabling-environment) sees what I see, so "this" is enough.

### Review surfaces for input

This part is an open question. I want dedicated review surfaces for input, and I can't yet say which of two things I mean.

One is a place to look over everything I've offered: what I said, drew, tapped and shared, in one view, so I can see what the agent has from me.

The other starts from the fact that my reaction to any output is the next input. Wherever I review what an agent made, I'm giving input.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 254" role="img" aria-labelledby="sot-rev-t sot-rev-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="sot-rev-t">Reviewing output is one kind of input</title>
<desc id="sot-rev-d">A loop: output, I review it, my reaction becomes the next input, which goes back to the agent. Today I review in three places: page notes, blog and website diffs, and board ink. A dedicated review surface is an open question.</desc>
<rect x="-10" y="-10" width="380" height="254" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="sot-rev-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker></defs>
<rect x="8" y="8" width="104" height="44" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="18" y="27.0" font-size="13" fill="#1d1d1b" font-weight="650">Output</text><text x="18" y="43.0" font-size="11" fill="#6b6a65">the creation</text>
<path d="M112 30 L126 30" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-rev-g)"/>
<rect x="128" y="8" width="104" height="44" rx="8" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/><text x="138" y="27.0" font-size="13" fill="#1d1d1b" font-weight="650">I review</text><text x="138" y="43.0" font-size="11" fill="#6b6a65">read · mark</text>
<path d="M232 30 L246 30" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-rev-g)"/>
<rect x="248" y="8" width="104" height="44" rx="8" fill="#e9f0f7" stroke="#2f5d8a" stroke-width="1.5"/><text x="258" y="27.0" font-size="13" fill="#1d1d1b" font-weight="650">Next input</text><text x="258" y="43.0" font-size="11" fill="#6b6a65">my reaction</text>
<path d="M300 52 L300 74 L60 74 L60 55" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-rev-g)"/>
<text x="180" y="90" font-size="11" fill="#6b6a65" text-anchor="middle">back to the agent</text>
<text x="8" y="116" font-size="10" fill="#6b6a65" font-weight="650">WHERE I REVIEW TODAY</text>
<rect x="8" y="124" width="108" height="44" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="18" y="143.0" font-size="13" fill="#1d1d1b" font-weight="650">Page notes</text><text x="18" y="159.0" font-size="11" fill="#6b6a65">Lavish</text>
<rect x="126" y="124" width="108" height="44" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="136" y="143.0" font-size="13" fill="#1d1d1b" font-weight="650">Blog + site</text><text x="136" y="159.0" font-size="11" fill="#6b6a65">live diffs</text>
<rect x="244" y="124" width="108" height="44" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="254" y="143.0" font-size="13" fill="#1d1d1b" font-weight="650">Board ink</text><text x="254" y="159.0" font-size="11" fill="#6b6a65">iPad + Pencil</text>
<rect x="8" y="182" width="344" height="44" rx="8" fill="#f3ecfa" stroke="#7a4fa8" stroke-width="1.5" stroke-dasharray="5 4"/><text x="18" y="201.0" font-size="13" fill="#1d1d1b" font-weight="650">? A dedicated review surface</text><text x="18" y="217.0" font-size="11" fill="#6b6a65">open: what I gave, what came back, or both</text>
</svg>
</figure>

Today I review in three places, each its own door:

- **Notes on a page.** I annotate a [Lavish](/how-igor-chops#the-review-board-lavish) page and send the batch.
- **Blog and website.** I mark up a blog post's or a site page's diff in [the previewer](/blog-editing-workflow#the-previewer) and send it to Larry.
- **Board ink.** I draw on an iPad board and Larry draws back.

I don't know what a dedicated surface is yet. The questions I can't answer:

- Is it a view of what I gave, a place to react to what came back, or both?
- Is it one surface, or one per kind of thing?
- Does it take ink, voice and typing at the same time?

## Processing (next)

The middle is Larry and the agents. Larry routes the work and the workers build it: Linux, wasm and web on a VM, and Xcode, simulators and devices on Macs. A loop checks the result and learns from how I react. History sits beside Larry, so he can look things up before he asks me.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 230" role="img" aria-labelledby="sot-mid-t sot-mid-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="sot-mid-t">The middle: Larry, workers and the verify loop</title>
<desc id="sot-mid-d">Larry, the hub, dispatches work to VM workers and Mac workers. A verify and learn loop checks the result with tests, screenshots and a nightly walk, reads my reaction, and sends failures back to the workers.</desc>
<rect x="-10" y="-10" width="380" height="230" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="sot-mid-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker><marker id="sot-mid-o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#1f7a55"/></marker></defs>
<rect x="70" y="6" width="220" height="44" rx="8" fill="#1d1d1b" stroke="#1d1d1b" stroke-width="1.5"/><text x="84" y="25.0" font-size="13" fill="#fbfaf7" font-weight="650">Larry · the hub</text><text x="84" y="41.0" font-size="11" fill="#d9d5ca">routes, remembers, dispatches</text>
<path d="M140 50 L92 70" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-mid-g)"/>
<path d="M220 50 L268 70" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-mid-g)"/>
<rect x="8" y="72" width="168" height="40" rx="8" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/><text x="18" y="89.0" font-size="13" fill="#1d1d1b" font-weight="650">VM workers</text><text x="18" y="105.0" font-size="11" fill="#6b6a65">Linux · wasm · web</text>
<rect x="184" y="72" width="168" height="40" rx="8" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/><text x="194" y="89.0" font-size="13" fill="#1d1d1b" font-weight="650">Mac workers</text><text x="194" y="105.0" font-size="11" fill="#6b6a65">Xcode · sim · devices</text>
<path d="M92 112 L92 130" fill="none" stroke="#1f7a55" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#sot-mid-o)"/>
<path d="M268 112 L268 130" fill="none" stroke="#1f7a55" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#sot-mid-o)"/>
<rect x="40" y="132" width="280" height="72" rx="8" fill="#fbf3dc" stroke="#9a6a00" stroke-width="1.5"/>
<text x="52" y="149" font-size="13" fill="#1d1d1b" font-weight="650">Verify + learn loop ↺</text>
<text x="52" y="164" font-size="11" fill="#6b6a65">tests · screenshots · a nightly walk</text>
<text x="52" y="179" font-size="11" fill="#6b6a65">my reaction: what I said, what I skipped</text>
<text x="52" y="194" font-size="11" fill="#6b6a65">a review after each piece of work</text>
<path d="M320 152 C352 152 356 92 352 92" fill="none" stroke="#1f7a55" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#sot-mid-o)"/>
<path d="M40 152 C6 152 4 92 8 92" fill="none" stroke="#1f7a55" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#sot-mid-o)"/>
</svg>
</figure>

Next for this section:

- **Verification that earns trust.** I stop checking only when the loop has shown its work.
- **Written facts that stay true.** They fail three ways: the same fact lives in five places, an old fact outranks a new one, or a restart drops whatever was only in the session.

<a id="output-next"></a>

## Output

Output is about managing attention. How attention gets grabbed, and how to use that well, is in [Manipulating Attention for Fun and Profit](/manipulating-attention).

Three questions: what comes back, how it reaches me, and how little it costs me to take in.

There are five channels, from least attention to most.

<figure style="margin:1.5em auto;max-width:560px;">
<svg viewBox="-10 -10 380 232" role="img" aria-labelledby="sot-chan-t sot-chan-d" font-family="system-ui,-apple-system,'Segoe UI',sans-serif" style="display:block;width:100%;height:auto;">
<title id="sot-chan-t">Output channels by attention</title>
<desc id="sot-chan-d">Five output channels, each carrying more and needing more attention: voice while driving (a yes or no), a glance while walking (one line), reading on the phone (one card), a rich page on the couch (a board), and interactive at the desk (a full review).</desc>
<rect x="-10" y="-10" width="380" height="232" rx="12" fill="#fbfaf7" stroke="#d9d5ca"/>
<defs><marker id="sot-chan-g" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="#6b6a65"/></marker></defs>
<text x="8" y="12" font-size="10" fill="#6b6a65" font-weight="650">BYTES OUT</text>
<rect x="8" y="94" width="64" height="18" rx="4" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/>
<text x="40" y="130" font-size="11.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">voice</text>
<text x="40" y="146" font-size="10.5" fill="#6b6a65" text-anchor="middle">yes or no</text>
<rect x="8" y="156" width="64" height="22" rx="11" fill="#fbf3dc" stroke="#9a6a00"/>
<text x="40" y="171" font-size="11" fill="#9a6a00" font-weight="650" text-anchor="middle">driving</text>
<rect x="78" y="78" width="64" height="34" rx="4" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/>
<text x="110" y="130" font-size="11.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">glance</text>
<text x="110" y="146" font-size="10.5" fill="#6b6a65" text-anchor="middle">one line</text>
<rect x="78" y="156" width="64" height="22" rx="11" fill="#fbf3dc" stroke="#9a6a00"/>
<text x="110" y="171" font-size="11" fill="#9a6a00" font-weight="650" text-anchor="middle">walking</text>
<rect x="148" y="62" width="64" height="50" rx="4" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/>
<text x="180" y="130" font-size="11.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">reading</text>
<text x="180" y="146" font-size="10.5" fill="#6b6a65" text-anchor="middle">one card</text>
<rect x="148" y="156" width="64" height="22" rx="11" fill="#fbf3dc" stroke="#9a6a00"/>
<text x="180" y="171" font-size="11" fill="#9a6a00" font-weight="650" text-anchor="middle">phone</text>
<rect x="218" y="46" width="64" height="66" rx="4" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/>
<text x="250" y="130" font-size="11.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">rich page</text>
<text x="250" y="146" font-size="10.5" fill="#6b6a65" text-anchor="middle">a board</text>
<rect x="218" y="156" width="64" height="22" rx="11" fill="#fbf3dc" stroke="#9a6a00"/>
<text x="250" y="171" font-size="11" fill="#9a6a00" font-weight="650" text-anchor="middle">couch</text>
<rect x="288" y="30" width="64" height="82" rx="4" fill="#eaf6f0" stroke="#1f7a55" stroke-width="1.5"/>
<text x="320" y="130" font-size="11.5" fill="#1d1d1b" font-weight="650" text-anchor="middle">interact</text>
<text x="320" y="146" font-size="10.5" fill="#6b6a65" text-anchor="middle">full review</text>
<rect x="288" y="156" width="64" height="22" rx="11" fill="#fbf3dc" stroke="#9a6a00"/>
<text x="320" y="171" font-size="11" fill="#9a6a00" font-weight="650" text-anchor="middle">desk</text>
<path d="M8 192 L350 192" fill="none" stroke="#6b6a65" stroke-width="1.5" marker-end="url(#sot-chan-g)"/>
<text x="180" y="208" font-size="11" fill="#6b6a65" text-anchor="middle">least attention → most attention</text>
</svg>
</figure>

### Two channels at once

The picture above makes me pick one channel. It turns out I can have two. When I'm on a voice call with my agent, a big page sits on the screen beside it. The voice says one sentence. The page holds the rest: what needs me in big type, and beside it what's running and what's done, each marked with the machine it's on. Along the top it counts the minutes since it last updated, since the call began, and since my last break.

{% include blob_image.html src="blog/call-page-christmas-2026.webp" alt="Screenshot of a call page in two parts. The large yellow side, headed Needs you, has three numbered items in big type: which magnet for a nose key holder, with four renders of the nose; read both attention drafts; and should the inbox ask how tired you are. The narrow dark side has a row of timers, then five running items and a short list of done ones in small type." %}

_My call page on Christmas Day. Only the yellow side needs me._

The two together get more out of my attention than either one alone:

- **Voice is for the back and forth.** It's quick, but it's gone once it's said, and it can't show me anything.
- **The page is the memory.** I can look away, come back, and see where things are. When I had to pick an icon, the three choices were right there and I said "B".
- **Numbers tie them together.** Things that need me are numbered, so I can answer out loud without explaining which one I mean.

What I had to fix on the first real call:

- **Say less.** The voice kept repeating what I'd asked for. If it's on the page, don't say it.
- **Show less.** The first page listed everything. Now it's three things that need me, a few words each, and old finished work folds away.
- **Say how fresh it is.** If I can't tell when the page last updated, I can't trust it.

### Different screens, different output

{% include alert.html content="**Written by AI:** Igor named the screens. What each one is for is Claude's first version, and the watch and iPad jobs are only suggestions, for Igor to correct." style="info" %}

The same answer takes a different shape depending on where it lands, smallest to largest:

- **Voice:** one sentence, gone once it's said.
- **Watch:** one line and a tap: yes, no, later.
- **Phone:** one decision, with a recommendation and buttons.
- **iPad:** one thing to read or mark up.
- **Laptop beside a call:** three things in large type.
- **Big monitor, or several:** many things at once, side by side.

More screen isn't only bigger, it's more things at the same time. The catch is that seeing more also asks for more attention. So the extra room is for comparing and glancing, not for more things that need me.

### Right-size the attention

The channels are about how an answer gets to me. The bigger win is asking me less. Every decision should get the least attention that still gets it right.

Today my agent had 78 things waiting for me. That's [psychic weight](/psychic-weight), even when I'm not looking at the list. So I asked it to go through them. 22 could just close: already done, already answered, or never a decision. 16 it could decide itself. 40 really needed me.

Two questions size a decision: what does a wrong answer cost, and how hard is it to undo?

- **Cheap and easy to undo:** the agent decides, and tells me after.
- **One of them is high:** one line and a recommendation. I say yes or no.
- **Both are high:** a page with the options, when I'm at my desk.

It's the [GTD](/gtd) triage, drop, do, delegate, defer, except now the agent runs it before I see the list. And no answer from me never counts as a yes.

Stakes aren't the only size. A five-minute decision that needs the whole history in my head is still a heavy one, and heavy ones wait until [I have the energy for it](/manipulating-attention#one-model-fit-the-task-to-your-energy).

Next for this section:

- **Pick the channel from my attention.** It should follow where I am, and [which room I'm in](/manipulating-attention#three-rooms), without me asking.
- **Send only the delta.** "Done, the second one too" beats a status report, because I already know the rest.
