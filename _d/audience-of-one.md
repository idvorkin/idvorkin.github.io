---
layout: post
title: "Built for an Audience of One"
permalink: /audience-of-one
tags:
  - ai
---

I use two apps that have exactly one user, and that's why they work. I also pay for software I could build this week. Those look like opposite habits, but I think it's one rule: build it when you're the only person who knows what good looks like, and pay when somebody else knows better.

{% include ai-slop.html percent="50" %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Two apps nobody else wants](#two-apps-nobody-else-wants)
- [The part that knows me](#the-part-that-knows-me)
- [Where I lost](#where-i-lost)
- [How I pick now](#how-i-pick-now)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

<a id="the-winchester-mystery-house-hyper-personalization-of-software-itself"></a>

## Two apps nobody else wants

AI [made code cheap](/chop-history#hyper-personalized-software), so I can build things that make no sense as products. Drew Breunig compares this to the [Winchester Mystery House](/ai-journal#the-winchester-mystery-house-of-software-when-code-gets-too-cheap-to-care-about), a mansion that kept growing rooms with no master plan.

[Context Grabber](/side-quests#context-grabber) started as an iPhone app that exports my health and location data, so my AI coach can see my body as well as my words. The rewrite, Grabber Native, kept growing. It has a whiteboard on the iPad where my coach draws back, and an article reader with a chat for each article.

The [Engine](/larry-cockpit), called the Cockpit until the end of 2026, is my decision dashboard. My coach files the decisions waiting on me into an inbox, and everything it makes for me lands next to the question that asked for it.

Together the two have become [my everything app](/everything-app): what needs me, my magic tricks, my packing lists, my trips and my printers, all in one place.

No product manager would ship either. Who else wants a dashboard inside their health exporter, or a coach that draws on their whiteboard? I didn't need to do user research, because I prompt it, I use it, and I know right away if it's wrong.

## The part that knows me

What makes these useful is my [AI second brain](/ai-second-brain). It knows what I've read and written, what I'm trying to do, and what I keep getting stuck on. Without it, a coach that draws on my whiteboard would be giving me the same advice it gives everyone.

I [tried this on writing](/hyper-personal#i-tried-it-a-post-that-rewrites-itself-for-you) too. I had my AI rewrite [four of my posts](https://idvorkin-ai-tools.github.io/posts-that-explain-themselves/) for made-up readers. One agent held what I meant, another held what the reader knew, and they haggled.

The honest result was accurate, but flatter. A busy new manager's agent got "If you don't have time for a hobby … you should reconsider" cut, and that line is _for_ her! Another reader's agent never mentioned that she sleeps badly, though my post has a whole section on sleep. So fitting me takes more than an AI that writes well. It has to know me, it has to speak up, and it can't just tell me what I'd like to hear.

<a id="why-saas-still-lives"></a>

## Where I lost

The voice keyboard is my counter-example. I could build one this week: record, transcribe, paste. Making it good takes a huge amount of tuning I don't know how to do, and I'm not even sure how [Wispr Flow](/ai-cockpit#voice-input---the-primary-interface) did it. So I pay.

That's the first reason software companies still get my money. I know my problem, but I don't always know the best solution. A company that has watched thousands of customers hit the same problem has seen the edge cases, and the obvious fixes that failed. My own build is capped by what I knew to ask for.

The second reason is that software rots. The afternoon build is the cheap part. Then an API changes, the phone updates, and a library I depend on ships a breaking version. Nobody is on call for my one-off tool except me. I feel this with my [pet projects](/pet-projects): the builds are fun, and the upkeep is where the time goes.

## How I pick now

I build it when the problem is narrow, when it's small enough to rewrite instead of maintain, when nothing bad happens if it breaks, and when the fit matters more than the features. That covers most of my personal tooling. It rarely covers payroll, security, or anything other people depend on.

The question I still can't answer is when to stop. I can always think of one more room.
