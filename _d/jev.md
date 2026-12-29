---
layout: post
title: "Cool Ways to Use Jev, an AI That Only Judges"
permalink: /jev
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

Jev is an AI that only judges. I ask it a yes-or-no question, and I get back a number from 0 to 1 instead of words. Does this comment need me? Say it gives 0.1: probably not. Did a card show in my magic practice? Say 0.9: probably yes.

{% include ai-slop.html percent="90" %}

{% include blob_image_float_right.html src="blog/raccoon-jev-verdict.webp" alt="The felt raccoon in a DID IT SHOW? t-shirt holding up the king of hearts, next to a small felt owl in a judge's wig holding up a paddle that says 0.1" %}

[Jev](https://docs.typesafe.ai/introduction) is a decision model from TypeSafe: a model built to pick an answer and put a number on how sure it is. So far it's good at both of those jobs, and not good enough yet at others.

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Two kinds of intelligence](#two-kinds-of-intelligence)
- [Did the card flash?](#did-the-card-flash)
- [Where else is a judge enough?](#where-else-is-a-judge-enough)
- [When not to use it](#when-not-to-use-it)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Two kinds of intelligence

The pair comes from [Thinking, Fast and Slow](https://en.wikipedia.org/wiki/Thinking,_Fast_and_Slow): System 1 is the fast gut answer, System 2 is the slow, careful thinking. TypeSafe named Jev's kind, [System One models](https://docs.typesafe.ai/concepts/system-one), after the fast one. To me an LLM is closer to System 2.

- **An LLM writes.** Ask it anything, and you get words back.
- **A decision model judges.** You ask a question with a fixed set of answers (yes or no, pick one, score it, draw a box around it), and you get numbers back. Jev is the one I use.

They're two different tools, but not two different species. Jev [starts from a pretrained language model](https://docs.typesafe.ai/introduction/machine-learning-primer) and reads plain English like one. The difference is what it was trained to give back: a decision and how likely it is to be right, instead of text. An LLM [can judge too](/ai-testing#llm-as-judge). It just has to write its verdict down.

Jev isn't the only decision model: OpenAI has a [Decisions API](https://developers.openai.com/api/docs/guides/decisions), and Google has [Gemini Decision](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-decision-2/). TypeSafe's CTO says ["Jev is just a classifier"](https://x.com/EGafni/status/2123880920142975355), and classifiers are old. What's new is how little work it takes to get one. For my [card detector](/side-quests#magic-monitor-card-detection) I had to train a model. To catch a card that shows, I wrote a sentence.

## Did the card flash?

I practice a card change over and over, and the whole time one card has to stay hidden. If it shows, magicians call that a flash, and it's hard to tell while I'm busy doing the move. So I'm trying Jev on the video, a frame at a time: can you see any of the hidden card?

I tested it on December 26, 2026, on 38 frames from four of my practice moves:

- **Card changes: 20 of 20 frames right.** I fixed the question and the cut-off before seeing any of these scores.
- **A different move: 15 of 16 right.** This is the weaker result, because I picked the question and the cut-off after trying them on those same frames. Two more frames were too unclear to count.
- **Speed and cost:** about 0.3 seconds a frame, and about 1.4 cents for a minute of video at 4 frames a second. That's at [half price through December 31](https://docs.typesafe.ai/models), so double it after.

It missed the frame where only an edge was showing. A flash shorter than a quarter of a second can fall between frames. It can also cry wolf: when I painted the hidden card out of four frames, one of them still came back as a flash. And this was saved frames, not live practice. TypeSafe itself says [images aren't ready for production](https://docs.typesafe.ai/images) yet.

The same trick works at the front door. Todd Dailey asked it "is a person in this frame?" and [it found 23 of 23 people](https://x.com/twid/status/2110540947834769746) on their doorbell camera, where their old setup found 14 (their numbers, October 2026).

## Where else is a judge enough?

- **Did I make all my points?** [Intelliprompter](https://docs.typesafe.ai/cookbooks/intelliprompter) is a teleprompter that listens and ticks off your points as you cover them. It's one small question per point, "how much of this have they covered?", asked again as you talk.
- **Does this comment need me?** Mine reads comments on public GitHub repos and drops the ones that are just "merged, thanks". In October and November 2026 it dropped 6 of 16 from other people. All 6 were right to drop, and it kept all 3 that needed an answer.
- **Which helper should hear this?** I talk to AI on calls, and some sentences belong with a different helper. The list of helpers is fixed, so it's a pick. It isn't good enough yet: over two calls on December 26, 2026, it caught 27 of the 42 sentences that should have gone over, and sent 10 of 73 that shouldn't have. On the second call it caught 3 of 10, and a plain word list beat it with 5 and no false alarms.
- **Was that answer a mistake?** Does what the AI just told me match what it looked up? This one is weak so far. On ten old calls it flagged 11 answers, and only 4 were real mistakes (December 26, 2026).
- **Is this card right before I see it?** My agents send me little cards with a decision to make. A judge can check each one against the thing it's summing up. I haven't built this one. TypeSafe has [a recipe](https://docs.typesafe.ai/cookbooks/verify_llm_outputs).

## When not to use it

- **You need words.** A reply, a summary, or the reason why. It has none to give.
- **Code can work it out.** Counting, math and dates are on TypeSafe's own list of [what it's bad at](https://docs.typesafe.ai/model-jaggedness).
- **It takes several steps to figure out.** That's a job for an LLM that can think it through.
- **You can't write the question down.** Jev answers the question you wrote, not the one you meant.
- **You haven't tested it on your own examples.** 0.9 is not a promise. This is [software with intelligence inside it](/whats-left#when-agents-are-part-of-the-software), so it needs [evals](/subjective-evals) like the rest.
