---
layout: post
title: "The AI Cockpit: My Control Surface for Multi-Agent Development"
permalink: /ai-cockpit
imagefeature: https://github.com/idvorkin/blob/raw/master/blog/raccoon-cockpit-next.webp
tags:
  - ai
  - tools
  - how
  - creating at the speed of thought
redirect_from:
  - /cockpit
  - /control-panel
alias:
  - /cockpit
  - /control-panel
---

Agents are slow. Not slow like "wait a second," slow like "go make coffee and come back." So you run several in parallel. But now you've got a different problem: you're an air traffic controller with no radar. You need a cockpit - a physical and software control surface that gives you visibility into what your agents are doing and lets you switch between them instantly.

{% include ai-slop.html percent="85" %}

<!-- prettier-ignore-start -->
<!-- vim-markdown-toc-start -->

- [Why You Need a Cockpit](#why-you-need-a-cockpit)
- [The Cockpit Today](#the-cockpit-today)
  - [Voice Input - The Primary Interface](#voice-input---the-primary-interface)
  - [Herdr - The Multiplexer](#herdr---the-multiplexer)
  - [Alfred - The Session Switcher](#alfred---the-session-switcher)
  - [Agent Dashboard - The Radar Screen](#agent-dashboard---the-radar-screen)
  - [GitHub Views - The Triage Queue](#github-views---the-triage-queue)
  - [Tailscale - The Network](#tailscale---the-network)
- [How the Pieces Fit Together](#how-the-pieces-fit-together)
- [What I'm Still Building](#what-im-still-building)
- [Historical Artifacts](#historical-artifacts)
  - [Stream Deck - The Physical Buttons](#stream-deck---the-physical-buttons)
- [The Meta-Question](#the-meta-question)

<!-- vim-markdown-toc-end -->
<!-- prettier-ignore-end -->

## Why You Need a Cockpit

Here's the thing about [CHOP](/chop) today: a single agent session is straightforward. You talk, it codes, you review. No cockpit needed. But the moment you run two agents in parallel, everything changes.

With parallel agents you need to:

- **See what each agent is doing** without SSH-ing around
- **Switch between agents instantly** - context-switching friction kills your flow
- **Talk to whichever agent needs you** without typing commands to navigate there first
- **Know when something needs attention** without constantly checking
- **Know what you can afford to spend** - several subscriptions means [managing tokens](/token-management) across them

This is the gap between [Stage 5 (single agent) and Stage 7 (specialized tools)](/how-igor-chops#the-8-stages-of-ai-coding) in the AI coding evolution. The agents themselves are fine. It's the human interface that's the bottleneck.

A cockpit solves this. Not with one tool, but with a stack of tools that each handle a different layer of the problem.

## The Cockpit Today

### Voice Input - The Primary Interface

I talk to my agents. It sounds ridiculous until you try it - then you can't go back. Talking to Claude is just like talking to another engineer - and that's the real insight. It's not about voice-as-input-method. It's that **talking** changes how you think. You do more stream of consciousness back and forth. You say things you'd never bother typing. Half-formed thoughts, rough directions, "actually wait, no, try this instead" - the kind of thing you'd say to a colleague at a whiteboard.

**Why voice for the cockpit specifically?** Two reasons. First, hands-free: I can look at the dashboard and switch agents - all while giving instructions. Voice doesn't compete with the other interfaces. Second, mobility: voice works from a phone, from the couch, from a treadmill. When agents are slow and you're waiting anyway, you don't need to be at a keyboard.

At home I use [Wispr Flow](https://wisprflow.ai/) for its speed and filler-word cleanup. At work, [SuperWhisper](https://superwhisper.com/) runs local models on M4 Max chips - no cloud, no privacy concerns.

The funny part: transcription quality barely matters. Agents are resilient to garbled input. I mumble half-formed thoughts and Claude figures out what I meant. Even the _input_ can be sloppy when the receiver is smart enough.

See more in my [AI Journal entry on voice coding](/ai-journal#using-voice-to-make-commands).

#### Custom hardware for voice

Software gets the headlines, but the hardware around voice matters more than I expected. Two pieces: a mic that hears me, and a button so I never reach for the keyboard.

{% include amazon.html asin="B0DNQ5D1H4;B0DYCN3G9W" %}

##### The mic matters more than I thought

A real lapel mic close to your mouth beats laptop and phone built-ins by a country mile. I used to think Siri dictation was terrible, but it turned out part of the problem was my input. The right microphone totally fixes it — Siri's now almost as good as Wispr Flow.

I use the Hollyland Lark M2S Mini Combo — wireless lavalier, 7g, USB-C plus a Camera RX, works with iPhone, Android, laptop, or camera, 300m range. I didn't actually buy it for this — I had it for another project, and it turned out to be the right tool for vibing too. So this isn't a "go spend a few hundred bucks" rec; it's a "if you already have a good lav, point it at Wispr or Siri" rec. More mic options as I try them.

##### A button for the voice

A $36 [ZTYTO scrolling ring](https://www.amazon.com/dp/B0DYCN3G9W?tag=ighe-20), a touchpad ring sold for scrolling TikTok. I remapped it in Karabiner so a tap toggles Wispr Flow and the right button hits Enter. Now I can dictate and send a prompt from the couch or the treadmill without touching the keyboard.

Wiring it up on a new Mac, once it's paired:

1. **Let Karabiner modify it.** Karabiner leaves mice alone by default. Turn on "Modify events" for the D06 Pro under Devices, which writes [these entries](https://github.com/idvorkin/Settings/blob/671d776/mac/karabiner.json#L2961-L2978). Over the 2.4G USB receiver it reports a different product ID (1025 instead of 257), so the config lists both.
2. **Add the rule.** [The rule](https://github.com/idvorkin/Settings/blob/671d776/mac/karabiner.json#L6-L63) only matches the ring, so my other mice keep working: tap runs a script, right click sends Enter, middle click becomes a left click.
3. **Toggle Wispr from the script.** Wispr Flow has no toggle you can call, but the app registers `wispr-flow://start-hands-free` and `wispr-flow://stop-hands-free`. They're undocumented; I found them in version 1.6.1583. [A short script](https://github.com/idvorkin/Settings/blob/671d776/mac/wispr_hands_free.sh) remembers which one comes next.

Nothing needs binding in Wispr. If Wispr stops on its own (silence, or Esc), the script doesn't know, so the next tap is a dud and the one after starts listening again.

The ring's model is the **D06 Pro** (ZTYTO is the seller brand); its [user manual](https://fccid.io/2A66I-D06/User-Manual/User-manual-7870474.pdf) is in the FCC filing.

<details markdown="1">
<summary>Pairing it with a Mac</summary>

- **On:** hold the scroll wheel 1 s. Fast blue flash = Bluetooth pairing; red and blue flashing together = 2.4G (USB receiver) mode. Press the two keys together for 1 s to switch modes.
- **Pair:** on power-up it reconnects to the last device, so first forget "D06 Pro" on the old phone or Mac, then add "D06 Pro" in the Mac's Bluetooth settings.
- **Off:** hold the wheel 5 s. It also turns itself off after 5 minutes unconnected.

</details>

For the full deep dive on why voice changes how you work with AI, see [You Need to Use Voice](/ai-operator#you-need-to-use-voice).

### Herdr - The Multiplexer

[Herdr](https://herdr.dev) is the backbone. It's a multiplexer that knows what an agent is: tmux persists terminals, Herdr persists agent workspaces and understands agent state. Same terminal, same SSH, same detach and reattach.

- **Agent state** - every workspace shows blocked / working / done / idle. Tmux knows a pane produced output. Herdr knows the agent is stuck on a permission prompt, so I go to the one that needs me.
- **An API the agents can use** - `herdr agent read | prompt | send-keys | wait`. `wait` blocks until an agent reaches the state you name, so a supervisor, human or agent, polls nothing.
- **Worktrees in one move** - `herdr worktree create` is branch, git worktree and workspace together.

The pen is not the herd. Herdr keeps N agents alive; the shared [chop-conventions skills](https://github.com/idvorkin/chop-conventions/tree/main/skills) are why they behave like one team. The full story is in [my journal](/ai-journal#herdr-the-agent-multiplexer-my-tmux-rig-was-trying-to-become), and [How Igor CHOPs](/how-igor-chops#the-upgrade-herdr) has a picture of the herd.

**Before Herdr** I spent a year teaching tmux about agents by hand: a [Rust picker](/ai-journal#rust-tmux_helper-10x-speedup-from-python) I ported from Python to get from 100ms to 14ms, [windows that rename to the running process](/ai-journal#tmux-config-overhaul), and `pick-links`. Herdr is what that rig was trying to become.

**`pick-links` made the move.** `rmux_helper pick-links` scans the current pane's scrollback and surfaces every PR URL, running server address, and IP as a TUI picker. It [works under both tmux and Herdr](https://github.com/idvorkin/Settings/commit/e28ed540f).

{% include image_float_right.html src="https://raw.githubusercontent.com/idvorkin/ipaste/main/20260417_111056.webp" %}

Pick an item and the URL lands on the Mac's clipboard. An Alfred hotkey — wired through [`y.py`](https://github.com/idvorkin/settings/blob/main/py/y.py), my yabai helper, to bring the browser window forward — reads the clipboard and opens the page. One pick in the picker, one hotkey on the Mac, and I'm on the URL. (Eventually this moves onto the [Agent Dashboard](#agent-dashboard---the-radar-screen) as a clickable row; then even the hotkey goes away.)

### Alfred - The Session Switcher

Alfred is the layer above the terminal. Herdr handles the agents; Alfred handles the rest of the Mac: which application, which window.

I use Alfred for:

- **Quick blog search** (`idv` keyword) - find any post without leaving what I'm doing
- **Screenshot capture and management** (`ss` keyword)
- **Window navigation** - jump between terminal windows, browsers, dashboards
- **Clipboard history** - copy from one agent's output, paste into another's context
- **Sharing a page with Larry** - one hotkey starts Wispr Flow and sends the page I'm on, with my selection. It's the input side of [my blog editing workflow](/blog-editing-workflow#my-updated-workflow)

I used to want an Alfred workflow that listed every agent session with its status and dropped me into the one I picked. [Herdr](#herdr---the-multiplexer) ships that.

### Agent Dashboard - The Radar Screen

{% include image_float_right.html src="https://raw.githubusercontent.com/idvorkin-ai-tools/agent-dashboard/main/docs/dashboard-screenshot.png" link="https://github.com/idvorkin-ai-tools/agent-dashboard" %}

The [Agent Dashboard](https://github.com/idvorkin-ai-tools/agent-dashboard) is the piece that gives you the bird's-eye view:

- **Auto-discovers running agents** across containers
- **Shows git status** - which branch, how many commits ahead, any conflicts
- **Shows PR status** - open, review requested, merged
- **Shows server status** - Jekyll instances, ports, health

I didn't build this. I gave the requirements and Claude built it itself. The irony of AI building its own monitoring tool isn't lost on me.

**Why it matters for the cockpit:** Without this, you're blind. You don't know which agent finished, which one is stuck, which PR needs review. With it, one glance tells you where to focus attention.

There's now a phone-sized companion to this, built by Larry: [the Cockpit](/larry-cockpit) folds open PRs, unfinished issues, running agents and the decisions waiting on me into one page I can read from anywhere on Tailscale. [My Everything App](/everything-app) shows what it does now.

### GitHub Views - The Triage Queue

The Agent Dashboard knows what my agents are _doing_ right now. GitHub knows what they've already _filed_. Different instruments, same cockpit. I keep two saved searches pinned in the browser — everything `idvorkin-ai-tools` touched in the last four weeks, sorted by recent activity:

- [Open PRs involving idvorkin-ai-tools](https://github.com/pulls/2294839?q=+%28involves%3Aidvorkin-ai-tools%29+++++state%3Aopen+archived%3Afalse+sort%3Aupdated-desc+created%3A%3E%40today-4w+)
- [Open issues & PRs involving idvorkin-ai-tools](https://github.com/issues/SSC_kgDOACMG4Q?q=%28involves%3Aidvorkin-ai-tools%29%20state%3Aopen%20archived%3Afalse%20sort%3Aupdated-desc%20created%3A%3E%40today-4w%20is%3Aissue%20is%3Apr)

One tab, one glance, full triage queue. Before I had these, agent PRs on stale branches just vanished from my attention; now the staleness is the sort key. For the long view, how much of that queue actually merges month over month, I check [Build Stats](/build-stats).

### Tailscale - The Network

Every agent runs on a Linux dev VM in my closet. Tailscale puts that VM on a private network that follows me across devices — same hostname, same URLs, from the couch or the treadmill or a coffee shop.

What this buys in the cockpit: every server an agent launches is reachable from wherever I am. Agent runs `jekyll serve` on the dev VM, the preview is at `http://c-5001:4000` from my phone browser. The [link picker](#herdr---the-multiplexer) catches server URLs out of the agent's stdout; one tap and the rendered page is on whatever device I have out. No port-forwarding. No ngrok tunnel. No SSH gymnastics.

Without Tailscale, every agent-launched server is a negotiation. With it, servers are just URLs.

## How the Pieces Fit Together

Here's a typical multi-agent scenario and how the cockpit helps:

**Setup:** Three agents running - one on a blog feature, one fixing tests, one updating docs. Each in its own Herdr workspace.

1. **Agent Dashboard** (browser tab) shows me all three agents, their git branches, and PR status. I see the test-fixer just opened a PR.
2. **Herdr** shows that agent as done. I jump to its workspace.
3. I review the PR, **voice** my feedback: "The test for the edge case with empty arrays is missing, add that."
4. While that agent works, Herdr shows the docs agent is blocked on a permission prompt. I jump there.
5. Repeat.

The cockpit turns multi-agent orchestration from "constantly lost and confused" into "air traffic control with good radar." It's not perfect yet, but it's the difference between Stage 5 and Stage 7. In [orchestrator](/ai-orchestrator) terms, the cockpit is the overview brick.

The cockpit is my side of the glass. The agents have instruments of their own — [Browsers for Machines](/browsers-for-machines) covers the ones they use to reach the web.

## What I'm Still Building

The cockpit is a work in progress. Here's what's on the list:

- **Dashboard notifications** - push alerts when an agent finishes or gets stuck, instead of me polling
- **Voice routing** - tell the _system_ which agent to talk to, not just talk into whichever terminal is focused. "Hey agent-2, run the tests."
- **Better merge coordination** - when two agents touch related files, detect the conflict before it happens
- **Session recording** - capture what each agent did in a session for later review. Some of this exists in [published CHOP logs](/ai-journal), but it's manual.

## Historical Artifacts

Parts of the cockpit I built, used and retired.

### Stream Deck - The Physical Buttons

{% include image_float_right.html src="https://raw.githubusercontent.com/idvorkin/ipaste/main/20260101_070739.webp" link="https://github.com/idvorkin/streamdeck-igor-vibe" %}

A [Stream Deck plugin](https://github.com/idvorkin/streamdeck-igor-vibe) gave me physical buttons for tmux pane hopping, toggling Wispr Flow, and a few utility keys. Buttons work by feel, the same reason cars have a volume knob. It was built for the tmux rig, and the [ring](#a-button-for-the-voice) took over the voice toggle. I built it in 30 minutes with AI: [journal entry](/ai-journal#stream-deck-plugin-in-30-minutes).

## The Meta-Question

Is all this cockpit infrastructure a waste? Every month, models get smarter. Maybe in six months, a single agent can handle what three do today, and I won't need parallel orchestration at all.

Maybe. But the meta-skill here isn't "how to configure tmux" - it's **how to build a human interface for AI delegation**. That problem isn't going away. The specific tools will change (tmux already became Herdr, Alfred might not exist), but the pattern of needing visibility, fast switching, and ambient awareness when orchestrating autonomous systems? That's permanent.

Same thing I said about [CHOP tools in general](/chop-history#is-this-a-waste): learn the transferable skills, hold the specific tools loosely.

There's also a psychological side to flying this thing — the flow, the dopamine, the hours that vanish. That's [The Psychology of Vibing](/vibing).

{% include summarize-page.html src="/how-igor-chops" %}
