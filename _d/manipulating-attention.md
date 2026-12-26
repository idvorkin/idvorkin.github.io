---
layout: post
title: "Manipulating Attention for Fun and Profit"
permalink: /manipulating-attention
tags:
  - emotional-health
  - how igor ticks
  - ai
---

Why can I watch 9 hours of TikTok without missing a beat? It takes nothing to [start](/activation#starting-energy), and it's really hard to [stop](/activation#stopping-energy). The work I care about is often the other way around. Can I swap them? This is about managing my attention while I'm [creating at the speed of thought](/building-at-the-speed-of-thought).

TikTok sucks up your attention, and something about that feels good, like it hacks flow. It turns out Claude Code with a bunch of terminals hacks flow the same way. Can we do it on purpose, and get something good for the time?

_Manipulating attention in the AI age._

{% include ai-slop.html percent="80" %}
{% include alert.html content="Early draft. I'm still working out what I think here." style="info" %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Why TikTok works](#why-tiktok-works)
- [TikTok's levers, and which ones I can borrow](#tiktoks-levers-and-which-ones-i-can-borrow)
- [Can we do it on purpose?](#can-we-do-it-on-purpose)
- [One model: fit the task to your energy](#one-model-fit-the-task-to-your-energy)
- [Three rooms](#three-rooms)
- [The won't-touch list](#the-wont-touch-list)
- [Where I'd use it](#where-id-use-it)
- [How it goes wrong](#how-it-goes-wrong)
- [Appendix: vibing got there by accident](#appendix-vibing-got-there-by-accident)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Why TikTok works

In the old days, reading a book took some attention. Watching TV took less. TikTok takes the least, so we went to TikTok, and it was great.

I think TikTok is so effective because it puts us in flow. Flow is one of the states that makes us really happy, and you don't realize you've lost time. It's what [a great hobby](/hobby) does too.

## TikTok's levers, and which ones I can borrow

**Borrow these:**

- **It starts by itself.** You open it and it's already playing.
- **One small piece at a time.** Nobody decides to watch 9 hours. You decide on 15 seconds, over and over. For learning: one card, one question.
- **The next one is already there.** No choosing, no gap where you could leave. In [a small experiment with 76 people](https://arxiv.org/html/2412.16040v1), turning off autoplay on Netflix made each sitting about 18 minutes shorter. For learning: finish one card and the next is up.
- **You never know what's next.** Most clips are so-so, and then one is great. For learning: mix the topics, and hide a good one among them.
- **It fits you.** It learns what you like without asking. For learning: an agent that knows what you know can pick something [just hard enough](#one-model-fit-the-task-to-your-energy).
- **You can't do it wrong.** Swipe, and nothing is lost.

- **One thing fills the screen.** A clip is [all you see, and the next few load behind it](https://www.eugenewei.com/blog/2020/9/18/seeing-like-an-algorithm). For making things: one result at a time, full size, with the queue out of sight.
- **It learns from what you skip.** A quick swipe tells it as much as a like does. For making things: throwing a draft away should teach the agent something, without a form to fill in.
- **Watching turns into making.** You can take the sound from a clip and make your own. For learning: let me change the example, right where I'm reading it.

**Leave this one:** it has no end. That's what makes it [so hard to stop](/activation#stopping-energy), and it's how 15 seconds becomes 9 hours. Keep the easy start, and build in a place to stop. Wordle did: [one puzzle a day, the same one for everybody](https://techcrunch.com/2022/01/12/josh-wardle-interview-wordle/), and that shared word is what people talked about.

## Can we do it on purpose?

I want to cross two things: being in flow, and getting a really good ROI on that time.

{% include quadrant-matrix.html
    title="Flow and what you get for it"
    subtitle="TikTok has the flow. I want the top right."
    x_label="In flow →"
    y_label="ROI →"
    q1_name="THE TARGET"
    q1_subtitle="Flow + good return"
    q1_traits="Learning you can't put down"
    q1_color="rgba(238,247,238,0.7)"
    q2_name="WORTH IT, BUT A SLOG"
    q2_subtitle="No flow + good return"
    q2_traits="Annotating traces<br>Learning something hard"
    q2_color="rgba(255,249,230,0.7)"
    q3_name="SKIP IT"
    q3_subtitle="No flow + poor return"
    q3_color="rgba(245,245,245,0.7)"
    q4_name="THE DRIP"
    q4_subtitle="Flow + poor return"
    q4_traits="A stream of TikToks"
    q4_color="rgba(255,238,238,0.7)"
%}

## One model: fit the task to your energy

When you're low energy, there's stuff you can get done, which is different from when you need high energy. So cross the energy you have with the load of the task, meaning how much you have to hold in your head to do it.

{% include quadrant-matrix.html
    title="Your energy against the task"
    subtitle="Aim for the top right, or the bottom left"
    x_label="Load of the task →"
    y_label="Your energy →"
    q1_name="FLOW"
    q1_subtitle="Fresh + heavy"
    q1_traits="If it stretches you<br>and nobody interrupts"
    q1_color="rgba(238,247,238,0.7)"
    q2_name="WASTED MORNING"
    q2_subtitle="Fresh + light"
    q2_traits="Busy, and nothing<br>big moved"
    q2_color="rgba(255,249,230,0.7)"
    q3_name="GOOD USE"
    q3_subtitle="Tired + light"
    q3_traits="Quick yes or no<br>Tidying"
    q3_color="rgba(238,247,238,0.7)"
    q4_name="AVOIDANCE"
    q4_subtitle="Tired + heavy"
    q4_traits="Then TikTok"
    q4_color="rgba(255,238,238,0.7)"
%}

There's also how difficulty and cognitive load impact flow, and fatigue on top:

- **Difficulty.** Csikszentmihalyi puts flow [between anxiety and boredom](https://creativetech.mat.ucsb.edu/readings/Csikszentmihalyi-Flow-Ch4.pdf): too hard and you worry, too easy and you're bored. Across 28 studies the match between challenge and skill had [a moderate link to flow](https://instituteofcoaching.org/resources/challenge%E2%80%93skill-balance-and-antecedents-flow-meta-analytic-investigation), so it helps but promises nothing.
- **Clutter.** Cognitive load theory, built for teaching, separates [the load of the material from the load of how it's presented](https://en.wikipedia.org/wiki/Cognitive_load). Stretched to work, the second kind is hunting for context, switching, and vague questions. My guess is that the first kind can feed flow and the second only breaks it.
- **Fatigue.** My [willpower is strong in the morning and drops](/activation#will-power). That's experience, not settled science: the lab version, where willpower runs down like a tank, [came out close to zero across 23 labs](https://doi.org/10.1177/1745691616652873). A whole day of hard mental work has a better case: in [one small study](https://doi.org/10.1016/j.cub.2022.07.010) it pushed people toward quick, low-effort rewards, which is a fair description of TikTok.

How to drive it:

1. **Give the fresh hours to one heavy thing.** Agents hold their questions until a natural stop, unless it's urgent. A new question keeps a run of light work going, but it breaks a heavy one.
2. **Keep a list for tired hours.** [GTD](/gtd) says to pick the next action by [context, time, energy and priority](https://gettingthingsdone.com/2023/01/choosing-what-to-do/). Energy is the one that's easy to skip. An inbox can help by asking how much attention you want to spend, a little, some or a lot, and showing only what fits.
3. **Turn TikTok's levers around.** It takes nothing to [start](/activation#starting-energy) and it's always hard to [stop](/activation#stopping-energy). What matters should be easy to start and easy to leave: one voice line, a page with three things on it, a question that arrives with its context and a pick, [sized to what it's worth](/building-at-the-speed-of-thought#right-size-the-attention). An endless inbox has it backwards, hard to start and no end.

My call page tries this. The three things that need me are large, running and done are small, and the cup lights up when a break is due.

{% include blob_image.html src="blog/call-page-christmas-2026.webp" alt="Screenshot of a call page in two parts. The large yellow side, headed Needs you, has three numbered items in big type: which magnet for a nose key holder, with four renders of the nose; read both attention drafts; and should the inbox ask how tired you are. The narrow dark side has a row of timers, then five running items and a short list of done ones in small type." %}

_My call page on Christmas Day. Only the yellow side needs me._

## Three rooms

I don't know if it makes sense to have separate tasks, but this is something about managing attention. So don't sort the tasks. Set up each room for one kind of attention, then pick the room.

- **[Cockpit](/ai-cockpit): run what's under way.** Decide, unblock, watch. Short attention, often. Nothing new starts here.
- **Workshop: make something from an idea.** Long attention, one thing. It's less about new knowledge. It's more about solving the question. No inbox, no status.
- **Study: where I try to learn new stuff.** Open attention, nothing due. This is where I'm accreting knowledge, and the [explainers](/explainers) are what piles up.

Things move between them. Something learned in the study becomes an idea for the workshop, and what the workshop starts goes to the cockpit to be run. A question too big for the cockpit goes back to the workshop.

## The won't-touch list

The cheapest distraction is the one already turned down. I call it my won't-touch list. It's like a reverse bucket list to remind myself, and [the list itself](/bucket-list#my-reverse-bucket-list) is already on this blog. The choice gets made once. Without the list it's made again each time the idea comes back, and [every choice gives resistance another chance](/activation#choices-excuses-and-energy-leaks).

An entry can carry an expiration, or a ripcord as to why: the reason it's there, and what would take it off again. Then no doesn't have to mean never.

Not built yet: the agent knows the list too, and says so when a new idea matches it.

## Where I'd use it

- **Learning.** If we can hack flow, we can make learning really efficient, so we're continuously learning and maximizing the ROI on our attention.
- **Work that's less fun but cognitively demanding.** Annotating traces, say, or learning something hard. With flow, maybe we get better throughput on that too.

## How it goes wrong

- **It's only a drip.** Aim it badly and you get just a stream of TikToks, which is like a dopamine drip. For me the pull is less the dopamine than [escaping my thoughts](/addiction#tiktok-thought-escape), and a stream with no gaps is good at that too.
- **You work on a part that could be removed.** There's nothing less efficient, and flow feels just as good while you do it. Elon Musk's version: "[The most common error of a smart engineer is to optimize a thing that should not exist](https://officechai.com/learn/elon-musk-describes-the-most-common-error-smart-engineers-make/)." So ask whether it should exist before you get into flow, because you won't ask after.
- **You never stop.** There's always one more prompt. Several of the nearly dozen developers in [one article](https://leaddev.com/ai/the-just-one-more-prompt-era-is-here) said that coding with agents wrecked their sleep. The [stopping energy](/activation#stopping-energy) doesn't drop because the work is good. Pick the stopping point before you start.
- **It gets too gamified, and you never reach the deeper attention.** Small wins keep coming, and you stay in the shallow end. When GitHub took its streak counter away, [days with just one contribution got rarer](https://arxiv.org/abs/2006.02371), so some of those had been there for the counter. Csikszentmihalyi, who named flow, called this [junk flow](https://fast.ai/posts/2026-01-28-dark-flow): it may be flow at the beginning, and then you're hooked on something that doesn't make you grow.

## Appendix: vibing got there by accident

You can get the same thing from [vibing](/vibing). Look, it has the same properties:

|                                | TikTok                             | A bunch of agents                       |
| ------------------------------ | ---------------------------------- | --------------------------------------- |
| **Starts by itself**           | It's already playing               | Say the idea, and an agent starts       |
| **One small piece**            | One clip                           | One question, one change                |
| **The next one is there**      | Autoplay                           | One agent stalls, another one needs you |
| **You never know what's next** | Most clips are so-so, one is great | Most results are so-so, one is great    |
| **It fits you**                | It learns what you like            | They're all your own ideas              |
| **You can't do it wrong**      | Swipe                              | Undo                                    |
| **It has no end**              | There's always another clip        | There's always another agent            |

So [you never drop out of flow](/vibing#why-multi-agent-covering-for-stalls). It happened almost accidentally, and I wonder if TikTok was an accident as well. Boris Cherny, who leads Claude Code, sees it too: "[we accidentally designed this product experience where it feels like TikTok or something](https://lexfridman.com/boris-cherny-katelyn-lesse-transcript/)." He doesn't mean it as praise. Your attention is fragmented, he says, and "it honestly feels bad." The difference is what's left when you stop: with the agents, you made something.
