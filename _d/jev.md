---
layout: post
title: "Decision Models: A Different Kind of AI Building Block"
permalink: /jev
redirect_from:
  - /decision-models
tags:
  - ai
  - magic
imagefeatureblob: blog/raccoon-jev-verdict.webp
---

<!--
INSTRUCTIONS FOR CLAUDE — do not render
- Never say how a trick is done, whose trick it is, or what the hidden object is. "The hidden card" is as far as it goes.
- Every number here is from a small test and carries its date. Re-check before changing one.
-->

A decision model is an AI that only judges. The one I use is Jev. I ask it a yes-or-no question, and I get back a number from 0 to 1 instead of words. Does this comment need me? Say it gives 0.1: probably not. Did a card show in my magic practice? Say 0.9: probably yes.

{% include ai-slop.html percent="90" %}

{% include blob_image_float_right.html src="blog/raccoon-jev-verdict.webp" alt="The felt raccoon in a DID IT SHOW? t-shirt holding up the king of hearts, next to a small felt owl in a judge's wig holding up a paddle that says 0.1" %}

So far it's good at both of those jobs, and not good enough yet at others. [Jev](https://docs.typesafe.ai/introduction) comes from TypeSafe, whose founder, Diogo Almeida, calls it ["a frontier-intelligence function call"](https://typesafe.ai/blog/introducing-system-one-models-and-jev): one small judgment you can drop into a program.

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Two kinds of intelligence](#two-kinds-of-intelligence)
- [Does this comment need me?](#does-this-comment-need-me)
- [Can you see the card I'm trying to hide?](#can-you-see-the-card-im-trying-to-hide)
- [Where else is Jev enough?](#where-else-is-jev-enough)
- [What does fast and cheap buy you?](#what-does-fast-and-cheap-buy-you)
- [How do you combine it?](#how-do-you-combine-it)
- [When not to use it](#when-not-to-use-it)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Two kinds of intelligence

[Thinking, Fast and Slow](https://en.wikipedia.org/wiki/Thinking,_Fast_and_Slow) splits thinking in two: System 1 is the fast gut answer, System 2 is the slow, careful work. A decision model is built to be the fast one. That's why TypeSafe calls Jev a [System One model](https://docs.typesafe.ai/concepts/system-one). They [don't like "decision model"](https://typesafe.ai/blog/dont-call-it-a-decision-model), because "Jev makes judgments, code makes decisions." The name stuck anyway, so I use it.

- **An LLM writes.** Ask it anything, and you get words back.
- **A decision model judges.** You ask a question with a fixed set of answers (yes or no, pick one, score it, draw a box around it), and you get numbers back.

They're two different tools, but not two different species. Jev [starts from a pretrained language model](https://docs.typesafe.ai/introduction/machine-learning-primer) and reads plain English like one. The difference is what it was trained to give back: a decision and how likely it is to be right, instead of text. An LLM [can judge too](/ai-testing#llm-as-judge). It just has to write its verdict down. When to believe a verdict like that is a course of its own: [LLM judges, mapped](https://idvorkin-ai-tools.github.io/llm-judges-field-map/).

Jev isn't the only decision model: OpenAI has a [Decisions API](https://developers.openai.com/api/docs/guides/decisions), and Google has [Gemini Decision](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/). TypeSafe's CTO says ["Jev is just a classifier"](https://x.com/EGafni/status/2123880920142975355), and classifiers are old. What's new is getting one on demand. For my [card detector](/side-quests#magic-monitor-card-detection) I had to train a model. To catch a card that shows, I wrote a sentence.

## Does this comment need me?

A boring one first. Jev reads comments on public GitHub repos for me and drops the ones that are just "merged, thanks". In October and November 2026 it dropped 6 of 16 from other people. All 6 were right to drop, and it kept all 3 that needed an answer.

<a id="did-the-card-flash"></a>

## Can you see the card I'm trying to hide?

Now a richer one. I practice a card change over and over, and the whole time one card has to stay hidden. If it shows, magicians call that a flash, and it's hard to tell while I'm busy doing the move. So I'm trying Jev on the video, a frame at a time: can you see any of the hidden card?

In a small test in December 2026, it got 35 of 36 frames right. It takes about 0.3 seconds a frame, and a minute of video at 4 frames a second costs about three cents.

It missed the frame where only an edge was showing. A flash shorter than a quarter of a second can fall between frames. It can also cry wolf: when I painted the hidden card out of four frames, one of them still came back as a flash. And this was saved frames, not live practice. TypeSafe itself says [images aren't ready for production](https://docs.typesafe.ai/images) yet.

The same trick works at the front door. Todd Dailey asked it "is a person in this frame?" and [it found 23 of 23 people](https://x.com/twid/status/2110540947834769746) on their doorbell camera, where their old setup found 14 (their numbers, October 2026).

<a id="where-else-is-a-judge-enough"></a>

## Where else is Jev enough?

- **Does this paragraph sound like AI?** [Sniff Test](https://github.com/DanRWilloughby/snifftest) checks a draft against your own rules. Code counts what can be counted, like long dashes. Jev gets one paragraph at a time and judges the rest, like a last sentence that only says it all again.
- **Is the crowd bored yet?** Someone made [an audience of 100 personalities](https://x.com/legitamit/status/2100713197502173373) to practice talking to. Each one asks Jev for itself whether it's bored of you yet, every time you speak. They say a round costs less than a cent.
- **What did you point at?** Say "make this red" while pointing at a drawing, and [Jev Canvas](https://github.com/gaborishka/jev-canvas) picks what "this" is, the action and the place. "What do you want for lunch" it leaves alone.
- **Did I make all my points?** [Intelliprompter](https://docs.typesafe.ai/cookbooks/intelliprompter) is a teleprompter that listens and ticks off your points as you cover them. It's one small question per point, "how much of this have they covered?", asked again as you talk.
- **Which helper should hear this?** I talk to AI on calls, and some sentences belong with a different helper. The list of helpers is fixed, so it's a pick. It isn't good enough yet: over two calls on December 26, 2026, it caught 27 of the 42 sentences that should have gone over, and sent 10 of 73 that shouldn't have. On the second call it caught 3 of 10, and a plain word list beat it with 5 and no false alarms.
- **Was that answer a mistake?** Does what the AI just told me match what it looked up? This one is weak so far. On ten old calls it flagged 11 answers, and only 4 were real mistakes (December 26, 2026).
- **Is this card right before I see it?** My agents send me little cards with a decision to make. A judge can check each one against the thing it's summing up. I haven't built this one. TypeSafe has [a recipe](https://docs.typesafe.ai/cookbooks/verify_llm_outputs).

## What does fast and cheap buy you?

Your gut is useful because it's always on. At 0.3 seconds and a tiny fraction of a cent a frame, a decision model can be too. I can ask about every frame and every comment, not just the ones that look worth it.

Almeida thinks people [focus "too much on speed and cost and not enough on reliability"](https://www.latent.space/p/jev). TypeSafe's bet is a new way to build software, with AI reliable enough to be ["an interface software could depend on"](https://typesafe.ai/blog/introducing-system-one-models-and-jev).

## How do you combine it?

A gut answer is only half of thinking. System 2 has to come from somewhere:

- **From code.** Almeida's recipe is ["AI (system one) + software (system two)"](https://x.com/CompleteSkeptic/status/2110248520343261385). Your rules stay in code, and the model gets only the small questions code can't answer. For the card flash, Jev scores a frame, and code checks the score against my cut-off.
- **From a bigger model.** Jev takes the clear calls, and only the doubtful ones go to an expensive LLM. In [one synthetic test](/ai-testing#humans-dont-agree-either) that scored 98.8%, against 99.0% for the LLM alone, at under a quarter of the cost.

## When not to use it

- **You need words.** A reply, a summary, or the reason why. It has none to give.
- **Code can work it out.** Counting, math and dates are on TypeSafe's own list of [what it's bad at](https://docs.typesafe.ai/model-jaggedness).
- **It takes several steps to figure out.** In [an October 2026 study](https://arxiv.org/abs/2610.24929), Jev got 97.5% right when an LLM could answer in one go, but only 74% when the LLM had to work it out first. Give those to an LLM that can think it through.
- **You can't write the question down.** Jev answers the question you wrote, not the one you meant.
- **You haven't tested it on your own examples.** 0.9 is not a promise. This is [software with intelligence inside it](/whats-left#when-agents-are-part-of-the-software), so it needs [evals](/subjective-evals) like the rest.
