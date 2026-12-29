---
layout: post
title: AI Developer
permalink: /ai-developer
ai_default_image: true
---

ML Engineer is a hot new job. It's the boys and girls who train and deploy models. I heard the word AI developer the other day, and I'll refer to it as AI application engineers. People who use AI to solve use cases. NOTE: This is not what most developers do today. What most developers do today is ask how can AI do the things I would have done (e.g. write the function).

{% include alert.html content="**This is NOT about vibe coding.** Using AI to write code for you? That's [CHOP](/chop). This post is about building AI applications - using AI to replace conventional software, not to write it." style="info" %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [AI Developer, vs a Software Engineer using AI](#ai-developer-vs-a-software-engineer-using-ai)
- [The 10 Commandments of the AI Developer](#the-10-commandments-of-the-ai-developer)
  - [1. The Bitter Lesson: Scale beats clever algorithms](#1-the-bitter-lesson-scale-beats-clever-algorithms)
  - [2. AI can replace a well-defined role, it cannot replace an unbounded problem](#2-ai-can-replace-a-well-defined-role-it-cannot-replace-an-unbounded-problem)
  - [3. Your secret sauce is the evals, then the training data - your prompt has no economic value.](#3-your-secret-sauce-is-the-evals-then-the-training-data---your-prompt-has-no-economic-value)
  - [4. Use the most expensive model you can as you prove you can solve the problem](#4-use-the-most-expensive-model-you-can-as-you-prove-you-can-solve-the-problem)
  - [5. Additional Commandment Ideas](#5-additional-commandment-ideas)
- [Programs, Human Code, AI](#programs-human-code-ai)
- [Several posts on this topic](#several-posts-on-this-topic)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## AI Developer, vs a Software Engineer using AI

Today, most software engineers are thinking how do I use AI to be a better programmer.

An AI developer would instead do:

- Be the PM, nail the use case.
- Figure out how much of it AI can do.
- Close the gap.

Laurie Voss (Arize AI, and before that a co-founder of npm) argues this is coming for every engineer, not only the ones building AI apps. Agents made code nearly free, so the bottleneck moved to review ([8x more code, only 30% faster shipping](https://youtu.be/kspZP5BgkEU?t=184)), and it will keep moving until it lands on the part agents can't pull from training data: what this customer means and what "good" looks like for them. He calls the job that's left the product engineer, the 1960s systems analyst and today's PM folded back into one person, and his advice for right now is to get your best people's judgment out of their heads and into specs, rubrics and evals ([what to do now](https://youtu.be/kspZP5BgkEU?t=1511)).

{% include youtube.html src="kspZP5BgkEU" %}

## The 10 Commandments of the AI Developer

### 1. The Bitter Lesson: Scale beats clever algorithms

Historical attempts at building intelligence have shown that methods that leverage computation and scale ultimately win over human-designed features and clever algorithms. Plan for scale, not just initial implementation.

### 2. AI can replace a well-defined role, it cannot replace an unbounded problem

Focus on specific, bounded use cases with clear success criteria. AI excels at replacing discrete functions but struggles with open-ended, multi-domain problems that require indefinite scope.

### 3. Your secret sauce is the evals, then the training data - your prompt has no economic value.

Competitive advantage comes from rigorous evaluation frameworks and quality training data, not from hiding prompts. Invest heavily in building comprehensive test suites and data pipelines. Hamel Husain teaches how: look at your data, write down how it fails, and measure those failures. I [mapped his talks](https://idvorkin-ai-tools.github.io/hamel-evals-field-map/).

Once the evals exist, they're the scoring function for [eval-driven hill climbing](/hill-climbing) — the agent proposes prompt variants, the evals score them, and you get to a winner faster than any human-in-the-loop iteration could.

### 4. Use the most expensive model you can as you prove you can solve the problem

Start with the best available model to validate your use case and establish a quality baseline. Don't optimize for cost until you've proven the problem is solvable. Once you have working evals and proven value, then optimize downward to cheaper/faster models while maintaining acceptable quality thresholds.

### 5. Additional Commandment Ideas

- **Design for failure modes explicitly** - AI will fail in unexpected ways. Build error handling, graceful degradation, and clear user feedback when things go wrong.

- **Version your prompts like code** - Track prompt changes, A/B test variations, and maintain rollback capabilities. Prompt engineering is software engineering.

- **Optimize the human-AI handoff** - The transition points where control passes between AI and humans are critical. Make them seamless and obvious.

- **Build domain-specific evaluation datasets** - Generic benchmarks don't predict performance on your specific use case. Create custom test sets that mirror real user scenarios.

- **Treat AI outputs as drafts, not final products** - Design workflows that assume AI output needs human review, editing, or validation before reaching end users.

- **Cache aggressively, compute selectively** - AI inference is expensive. Cache common queries, precompute frequent operations, and only invoke models when truly necessary.

- **Monitor model drift and data shift** - AI performance degrades over time as real-world data changes. Build monitoring to detect when retraining or prompt updates are needed.

- **Design for explainability from day one** - Users need to understand why AI made specific decisions. Build in reasoning traces and confidence indicators.

- **Start with narrow scope, expand gradually** - Begin with the smallest viable AI-powered feature, validate it thoroughly, then incrementally expand capabilities.

- **Prioritize user agency over automation** - Give users control over AI actions. Suggest rather than execute, confirm before taking irreversible actions.

## Programs, Human Code, AI

At the hand-wavy level, programs are workflow and computation, where computation is defined recursively.

In the before times, all workflow and computation was defined in explicit code and the code was written by humans.

The first stage/category of AI evolves from having the AI help write the code, to having the AI write highly specified code itself, to writing code from very vague specifications.

The next stage/category of AI is having AI do leaf computation. This evolved from very specialized (digit recognition), spell checking, to more general - generate an image.

The final stage/category of AI is when AI does the higher level of workflow as well. Ask the user what they want, and do it.

Just like there are autonomous driving levels:

1. Human writes code
2. AI helps write code
3. AI writes code
4. AI writes code from vague specifications
5. AI does leaf computation
6. AI does higher level workflow
7. AI does everything

The AI developer strives to get the AI to the highest level possible

## Several posts on this topic

{% include summarize-page.html src="/ai" %}
