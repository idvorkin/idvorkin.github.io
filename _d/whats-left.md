---
layout: post
title: "What's Left in Engineering?"
permalink: /whats-left
tags:
  - ai
  - software engineering
redirect_from:
  - /whats-left-in-engineering
ai_default_image: true
imagefeaturelocal: raccoon-whats-left-plan.webp
---

If the agent writes the code, reviews the code, and merges the code, what's left for me? I keep landing on two jobs. One: articulate what should be built, then iterate on that. Two: make sure it's right, both when it's first built and while agents keep changing it. The second one isn't about code quality. And I already had a name for part of it, from a post I wrote long before agents existed.

{% include alert.html content="There's some probability that there will be no jobs left. Until that point, so long as there are jobs, I'm pretty sure I'll have one." style="info" %}

{% include repo_image_float_right.html src="raccoon-whats-left-plan.webp" alt="The felt raccoon in a green PLAN t-shirt studying a blueprint while three small robots lay bricks and swing a hammer on a half-built brick house behind him" %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Job 1: Articulate what should be built, then iterate](#job-1-articulate-what-should-be-built-then-iterate)
  - [Old-school understanding requirements](#old-school-understanding-requirements)
  - [Simplify what the AI hands you](#simplify-what-the-ai-hands-you)
  - [Iterate at the speed of thought](#iterate-at-the-speed-of-thought)
- [Job 2: Make sure it's right](#job-2-make-sure-its-right)
  - [Old-school software verification](#old-school-software-verification)
  - [Make sure it can change over time safely](#make-sure-it-can-change-over-time-safely)
    - [What good software means now](#what-good-software-means-now)
    - [What makes software safe to change](#what-makes-software-safe-to-change)
  - [When agents are part of the software](#when-agents-are-part-of-the-software)
- [This is what architecture was always for](#this-is-what-architecture-was-always-for)
- [What's Left in Engineering, as of December 2026](#whats-left-in-engineering-as-of-december-2026)
- [Appendix: Other people's articulations](#appendix-other-peoples-articulations)
  - [Boris Cherny, December 21, 2026](#boris-cherny-december-21-2026)
  - [Kun Chen, December 2026](#kun-chen-december-2026)
  - [Steve Yegge, December 2026](#steve-yegge-december-2026)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

<a id="job-1-iterate-on-the-job-to-be-done"></a>

## Job 1: Articulate what should be built, then iterate

The code was never the point. Somebody hires the app to do a job - that's the jobs-to-be-done framing - and the only question that matters is whether the app does the job. When building was expensive, we spent most of our time on the building and called the job "requirements." Now building is close to free, and the loop that's left is: guess the job, ship, watch what people actually do, adjust. Boris Cherny, who started the Claude Code team, [sees the same shift](#boris-cherny-december-21-2026). His version of this job includes "the process for verifying assumptions", so checking them is part of it, not something that comes after.

### Old-school understanding requirements

This part didn't go away. I still have to understand what people need, and what they'd use.

Watch what people do, not what they say. [Desire paths](/product#desire-paths-a-methodology-for-discovering-revealed-preferences) - the worn trails that show up where people walk instead of where the planner drew the sidewalk - are the whole method. The app's feedback is the worn grass: the logs, the feature nobody touches, the workaround everyone uses. The speed of that loop is the thing to optimize now, and the loop is mostly not code.

<!-- TODO(igor): your story. One app where the JTBD/feedback loop was fast, or one where it wasn't and you shipped the wrong job for a month. Swing analyzer? Stack picker? -->

### Simplify what the AI hands you

<div style="float:right;width:min(100%,max(52%,370px));margin:0 0 1em 1em;">
<div style="font-weight:bold;line-height:1.4;">Waterfall</div>
<img src="/images/car-strip-waterfall.webp" alt="Felt toys in a row: one wheel, two wheels on an axle, a bare chassis on four wheels, then a plain blue car." width="1200" height="300" loading="lazy" decoding="async" style="display:block;width:100%;height:auto;border-radius:8px;margin:0 0 0.6em;" />
<div style="font-weight:bold;line-height:1.4;">Agile</div>
<img src="/images/car-strip-agile.webp" alt="Felt toys in a row: a skateboard, a scooter, a bicycle, a motorbike, then the same plain blue car." width="1200" height="300" loading="lazy" decoding="async" style="display:block;width:100%;height:auto;border-radius:8px;margin:0 0 0.6em;" />
<div style="font-weight:bold;line-height:1.4;">AI</div>
<img src="/images/car-strip-ai.webp" alt="Felt cars in a row: an orange car with purple wings, rockets, a water slide, a disco ball, horns, a satellite dish and a garden on its roof; a blue car with wings, a rocket and a dish; a blue car with a fin and an antenna; then the same plain blue car." width="1200" height="300" loading="lazy" decoding="async" style="display:block;width:100%;height:auto;border-radius:8px;margin:0 0 0.6em;" />
</div>

We used to have to build from smallest to biggest. Now we get the opposite problem: AI makes it far too complicated, and we have to simplify it. You start with [The Homer](/ai-journal#waterfall-agile-ai-start-with-the-homer-then-take-things-off), the car with every feature, and take things off until it's the car you wanted. The idea is from a drawing that came to me through [Simon Willison](https://simonwillison.net/2026/Dec/18/hang-xu/); I don't know who drew it.

### Iterate at the speed of thought

With AI, I find out what I want by saying something, looking at it, and saying the next thing. That's [building at the speed of thought](/building-at-the-speed-of-thought).

The uncomfortable corollary is that assessment becomes the bottleneck. If one person can run [200 times the projects](/how-igor-chops#what-happens-when-execution-is-no-longer-the-bottleneck), nobody has 200 times the attention to judge them. Think of a multimeter: it costs 100 times as much to build as the resistor it checks. So let's not get confused: code is the resistor now, checking it will cost more than building it, and we'll need to find new ways to do verification. Which is why evals ([part of job 2](#when-agents-are-part-of-the-software)) matter so much: once the job is written down as a scoring function, the agent can [hill-climb](/hill-climbing) toward it while I look at the result, not the diff.

<a id="job-2-keep-the-code-changeable-by-agents"></a>

## Job 2: Make sure it's right

There are three kinds of making sure. Two of them are old, and one is new.

### Old-school software verification

Does it do what I asked? In the old school, we did a lot of the testing by hand, just by using the thing while we were building it. That no longer happens. The agent built it, and it could be completely wrong, so verification takes more thinking now. The new focus is on how the agent can bring me the evidence, and how the code can be correct by construction.

For evidence, what works is tests the agent runs, not tests I run. [Tests as the specification](/how-igor-chops#what-works-well---review-this-weekly): the clearer the tests, the less I intervene. If the agent writes the code and I do the manual testing, I've hired myself as the junior tester. The [SDETs were ahead of their time](/how-igor-chops#revenge-of-the-sdet).

<a id="it-changes-over-time"></a>

### Make sure it can change over time safely

Right on the day it ships isn't enough. The agents have to keep it right through every change after that. Correct by construction belongs here too, because it has to do with [the architecture](#this-is-what-architecture-was-always-for) and how well it can change over time.

<a id="the-bar-moved"></a>

#### What good software means now

Most of the code in my projects is dark: I don't read it. Reviewing agent output costs more human time than the agent spent producing it, so human review of every line stopped being a thing a while ago. That changes what "good code" means. The old bar was "would a senior engineer be happy reading this?" The new bar is: **can the next agent make a change here without breaking something it can't see?**

That's not code quality. Pretty code with no tests fails this bar. Ugly code with sharp tests and tight seams passes it. Code quality was always a proxy for changeability, something humans could eyeball because the real thing was hard to measure. Now I can measure the real thing directly: the agent made a change, did anything break?

I know what failing looks like. I looked up one day and an agent had built [two complete UIs for my swing analyzer](/dark-factory#complexity-collapse), one in React and one in jQuery. Nothing a test would catch; the system had just lost its center. Every change after that broke something somewhere else. That's the [progress limit](/dark-factory#limit-2-progress-the-one-they-miss) on a dark factory, and this part of job 2 is the work of staying on the right side of it.

<a id="what-the-bar-actually-demands"></a>

#### What makes software safe to change

Beyond the tests, the things that keep an agent from breaking stuff are the boring ones, and none of them are "write nicer code":

- **Contracts at the seams.** Small modules with explicit interfaces, so a change has a bounded blast radius and the agent only has to hold one piece in its head. The seams are what let an agent that has never seen the repo work in it safely.
- **The system says when it's broken.** Nobody is watching, so a silent failure is a permanent one. Loud errors, logs the agent can read, a health check it can run before it declares victory.
- **Conventions as code.** The [CLAUDE.md and conventions repo](/how-igor-chops#the-chop-conventions-repo) are the rules this agent follows so the next agent follows them too. A bad convention breaks every future change; a bad function breaks one.
- **One obvious place for every change.** The cleanest definition of good architecture I know: in a well-structured system there's exactly [one logical place](/dark-factory#complexity-collapse) to make any given change. If the agent has to guess where, it will guess differently each time, and you get two UIs.

My first attempt at measuring the new bar on my own blog is [three deterministic checkers](/ai-testing#grading-the-agent-with-smevals): did the edit land, did the generated table of contents stay correct, did anything else change. No judge, no taste. Just "did the agent change what I asked and nothing else." That's the bar, in miniature.

<!-- TODO(igor): your story. Either the time an out-of-context agent change broke something (the 2003 network stack parallel from /chop?), or the time the seams held and an agent made a safe change to code you'd never read. -->

<a id="job-3-evaluate-ai-systems"></a>

### When agents are part of the software

This is the new one. Now we have a new type of software, with intelligence embedded in it, and assessing that is super hard. When agents are part of the software, how do I make sure they're doing a good job? That's what evals are all about, and they live in their own posts: [AI Testing](/ai-testing) is how to measure AI, and [AI Eval Tools](/ai-eval-tools) is the software to run it with.

<!-- TODO(igor): link the evals recipe page once it merges -->

## This is what architecture was always for

Here's the part that made me laugh. I wrote in [Software Design and Architecture](/design), years ago: software is measured in two dimensions, use cases and malleability. Use cases are what the software does for the user. Malleability is how easily you can change it. And malleability is the evaluation function for an architecture, because over the life of a system there will be far more changes than there was original building.

Those are still my two jobs. Job 1 is the use-case dimension. Malleability is the middle of job 2, keeping it right while it changes, and it's what makes correct by construction possible. The agents didn't invent a new problem; they removed the typing that was hiding the old one.

What changed is the price of craft. When writing code was the expensive part, "architecture" was the thing you did in the margins, if the PM let you. Now craft is nearly free, so [architecture beats craft](/chop#the-skills-that-matter-now) by a wider margin every month. What didn't change is the test of a good architecture: a person who didn't write the system and can't hold all of it in their head can still find the one place to make a change and make it safely. That was always the junior engineer. Now it's an agent with no memory of last week, a thousand times a day.

So the honest answer to "what's left?" starts with the two things that were always the hard part. Working out what should be built, and making sure it's right, today and after the next thousand changes. We used to bury them under a pile of typing.

<!-- TODO(igor): a line on when you first learned the malleability framing (the 2017 Clean Architecture notes? earlier?), so the "years ago" has a real date and a real story behind it. -->

{% include summarize-page.html src="/design" %}
{% include summarize-page.html src="/dark-factory" %}

<a id="whats-left-in-engineering-the-early-read"></a>

## What's Left in Engineering, as of December 2026

{% include alert.html content="There's some probability that there will be no jobs left. Until that point, so long as there are jobs, I'm pretty sure I'll have one." style="info" %}

On one hand, it seems like everything we used to do is now done by agents. On the other hand, we all seem to be busier than ever. Everybody I know in software engineering is a hell of a lot busier at work, and now has infinite stuff they can do at home. That's my early read on whether there will be jobs left.

<!-- TODO(igor): your own example. What are you busier with now, at work and at home, that you couldn't have taken on before agents? -->

## Appendix: Other people's articulations

### Boris Cherny, December 21, 2026

Boris started the Claude Code team. From [his post on the software singularity](https://borischerny.com/ai/2026/12/21/software-singularity.html):

> I am increasingly finding that most of the work it takes to build software is no longer the coding; rather, it is articulating what should be built: the product problem, the high level system design, the process for verifying assumptions.

> Every day, it feels like the limit is no longer the code – it is my own ability to imagine what's next.

That's my job 1. He doesn't get into checking agents that are part of the product.

### Kun Chen, December 2026

Kun makes no-mistakes and Infinitary, and used to be an L8 engineer at Meta. How he sums up his day at the end of [Agentic Engineering: State of the Art](https://youtu.be/qAfbI1Y8hzk?t=7385) (December 13):

> How I articulate inputs to a single orchestrator first mate. How I apply my judgment and give feedback to the agent one decision at a time.

Those are my two jobs. He also [puts the work in shaping the factory](https://x.com/kunchenguid/status/2130221564482535474) (December 8), which is keeping it right while it changes:

> so what you need is not the factory, but people who can continuously figure out what the right factory should be for your team.

### Steve Yegge, December 2026

From [his post on software factories](https://x.com/Steve_Yegge/status/2127977854944288923) (December 1):

> As all other bottlenecks disappear, your attention is the last constraint. It's the one resource that isn't elastic.

That's my point about assessment becoming the bottleneck. Then he [adds one I don't have](https://x.com/Steve_Yegge/status/2133880704203415654) (December 18):

> But ultimately courage is a human characteristic. And in order to be maximally courageous next year, you will have to ignore LLMs, especially Claude, who want to hold you back.
