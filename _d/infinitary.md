---
layout: post
title: "Infinitary: My Other First Mate"
permalink: /infinitary
redirect_from:
  - /first-mate
  - /firstmate
tags:
  - ai
  - tools
  - how igor ticks
imagefeaturelocal: infinitary-idle-screen.webp
---

[Infinitary](https://getinfinitary.com) is the next version of [firstmate](https://github.com/kunchenguid/firstmate), by [Kun Chen](/how-igor-chops#kun-chen), the less crazy version of Steve Yegge. You talk to one first mate, and it runs a crew of AI agents. I've been running it since December 28, next to [Larry](/larry), so I keep comparing the two.

{% include ai-slop.html percent="85" %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [What it does that Larry doesn't](#what-it-does-that-larry-doesnt)
- [When nobody's talking to it](#when-nobodys-talking-to-it)
- [Copy it, use it, or both?](#copy-it-use-it-or-both)
- [What it's building: Exercise Analyzer](#what-its-building-exercise-analyzer)
- [What it costs me](#what-it-costs-me)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## What it does that Larry doesn't

- **Many machines, many accounts**: work goes to whichever of [my computers](https://docs.getinfinitary.com/your-other-computers/) takes it, and when one Claude account runs out, [its tasks move to another](https://docs.getinfinitary.com/subscriptions-and-quota/). Larry only tells me how much I have left.
- **Cards vs chat**: decisions come back as [a stack of cards, one at a time](https://docs.getinfinitary.com/cards-and-decisions/). Larry has cards too, but mostly we chat.
- **Detailed tracking on everything**: every task keeps [what I asked, what changed and what I decided](https://docs.getinfinitary.com/tasks-and-crewmates/).
- **Settings per GitHub project**: [where it runs, how careful it is, and whether it asks before merging](https://docs.getinfinitary.com/projects/).

And one they share: you can [call the first mate](https://docs.getinfinitary.com/the-first-mate/) and talk out loud, same as Larry.

## When nobody's talking to it

It's definitely out there. There's a ship theme, with a first mate and a crew, and the first mate is a glowing cube with eyes. This is it idling:

![Infinitary's idle screen, dark grey. In the middle floats a purple wireframe cube with two glowing eyes, the first mate. On the left, four small faint shapes are tasks on Igor's MacBook Air. On the right, dozens of tiny shapes form a spiral with arrows between them: the tasks on the other Mac.](/images/infinitary-idle-screen.webp)

## Copy it, use it, or both?

I go back and forth:

1. **Copy its features into Larry.** I'd rather have it all in one place.
2. **Just use Infinitary.** It already works, and someone else fixes it.
3. **Both, which is what happens right now.** Larry hands work to Infinitary, and features get copied back and forth.

Into Larry, so far: a before and after picture with a line you drag, old and new wording marked in the text, and a tag on the option the agent would pick. Infinitary's code is open source, so its crew ported them into Larry's cards.

Back the other way it's been [bug reports](https://github.com/infinitary-labs/infinitary-apps/issues?q=author%3Aidvorkin) and one [fix for calls that stay on the wrong microphone](https://github.com/infinitary-labs/infinitary-apps/pull/3743), still open.

## What it's building: Exercise Analyzer

[Exercise Analyzer](https://github.com/idvorkin/exercise-analyzer) is my iPhone and Apple Watch app for lifting, and Infinitary's crew builds it now. It counts my reps two ways:

- **From video, works**: the phone on a tripod finds my joints in every frame, counts the reps and scores the form of each one. It does six exercises, from kettlebell swings to pull-ups, all on the phone.
- **From my wrist, still being tried**: the watch counts swings and pull-ups live from how my wrist moves, no camera. On 21 recorded sets it got 15 right and was one or two reps high on the other 6. At the gym on December 31 it logged three swings that were probably just my setup, and it doesn't see get-ups yet.

Next up are the speed and power of each swing, and a stick figure moved by the watch's data. Neither is in the app yet.

## What it costs me

Four days, December 28 to 31, Claude only, at API list prices:

<div class="table-responsive small" markdown="1">

| Estimated value         | Infinitary  | Larry     |
| ----------------------- | ----------- | --------- |
| The one I talk to       | \$658       | \$691     |
| Everyone working for it | \$5,745     | \$294     |
| **Total**               | **\$6,403** | **\$985** |

</div>

_Infinitary: its own usage page. Larry: [ccusage](https://github.com/ryoppippi/ccusage) over the Claude Code logs, at [Anthropic's prices](https://platform.claude.com/docs/en/about-claude/pricing). Both read on the evening of December 31, so the last day isn't over._

So the two I talk to cost about the same. The difference is the crew: Infinitary finished 712 tasks in those four days.

![Top of Infinitary's usage page: 712 tasks finished, 7 models used, and four daily bars, the last one, today so far, the tallest. Under Where it went: First mate, your conversation, $658.38, and context-grabber, $1,876.](/images/infinitary-usage.webp){: width="470"}

It's not a fair race. Infinitary also builds and tests my apps on the Macs, and even works on Larry's own dashboard. Larry's number is one machine, and its main session does a lot of the work itself. So this says who's busier, not who's better value.

I didn't pay any of that. Estimated value is what the same tokens would cost through the API, and both run on the same [subscriptions](/ai-subscriptions), \$472 a month before tax. Larry's pay-as-you-go extras, like pictures and video, add about \$57 in 30 days.

![Larry's usage page, Subscriptions, $472 a month before tax: two Claude Max plans at $200 each, Codex Plus $20, Grok $30 and ElevenLabs Creator $22, each with bars for how much is left.](/images/larry-subscriptions.webp){: width="430"}
