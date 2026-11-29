# IndyDevDan learning

Tyler watches IndyDevDan, human first. An agent helps after that. This repo is where he documents that learning and develops his own system: software that builds software.

This README is the watch order. [AGENTS.md](AGENTS.md) is how an agent studies the matching code and refreshes the video metadata. Dan's repos are not copied here.

The order is a curriculum. The Published column is when Dan uploaded the video. Play from the top.

The private YouTube playlist **Self-hosted next 10** on Tyler's account holds these 50 videos in this same order. The videos themselves are public on [IndyDevDan](https://www.youtube.com/@indydevdan) (channel `UC_x36zCEGilGpB1m-V4gmjg`).

## Objective

1. Document IndyDevDan and learn him. Tyler watches the video. An agent then helps develop the system from what he watched.
2. Decide what Tyler's harness will be and what it will use, and what it will not. Each video page indexes the transcript items and the repos. A thing can be real, indexed, and known, and still be something the harness will not do.
3. Give every video a page in the workbook. The workbook is the frontend Tyler flips through while he learns. A page shows frames for the high-level concept. Once that concept is implemented, the page is where he tries it. The pages change as the harness changes. He uses them to track the learning and to grow confidence in the system.

## Harness

Decided:

- Cloudflare carries almost all of the infra, the workflows, and the model serving.
- A tunnel reaches the hosts that serve local LLMs, MCPs, and decision models.
- Cloudflare AI Gateway models are welcome, especially on the free tier, and especially during development.

Everything else stays open until a video page marks it. The mark is one of: the harness will use this, the harness will not use this, or not yet decided.

## Workbook

One page per video. The page shows frames from the mirror cache for the high-level concepts, and it holds the repos and transcript items with the harness mark above. When a concept is implemented, the page is where Tyler tries it. He moves back and forth across the pages.

Pages are added when he asks, as he watches. Frames and transcripts stay in the mirror. A page points at them.

Open the workbook at `https://workbook.localhost/indydevdan-learning/workbook/core.html`, served by portless (see [AGENTS.md](AGENTS.md)). The core holds Tyler's Agentic System Core Principles, overall progress, the build order, the decisions to make first, and the ledger of every decision. Each video page plays the video inline and tracks watched time, lists the decisions it raises with a choice for each, and shows its minimum implementation as a playable flow. Agents read every video from its transcript and frames, so every mark stays a proposal until Tyler chooses.

## Where this stands

Done:

- The mirror index at `/Users/mbp/workspaces/disler` has 76 IndyDevDan videos: his uploads over 4 minutes in the indexed window, plus older videos cited from the checkout READMEs.
- The last 50 uploads over 15 minutes are the path below, from 2025-12-15 through 2026-11-23. 50 of those 50 have storyboard frames cached beside the mirror. The cache is a JPEG when the picture changes, not a downloaded video.
- 27 of the 50 have a local checkout. Other GitHub repos named in a description are linked in the Code column and marked "not cloned".
- 38 of his public repos are cloned under `/Users/mbp/workspaces/disler`, each tracking `origin/main`. That directory is not a git repo. Nothing gets committed there.
- The private playlist contains each of the 50 once, sorted by hand to match this page.

Next:

- Tyler watches from the top. Basics, then a footing, then the model slots, then software factories with the human near the loop.
- A workbook page is added for a video when Tyler asks. The page holds the concept, the frames, and the harness mark.
- Skills wait. The harness adds one when it is mature enough, and it adds it in this repo.
- The earlier catalog stays reference. Whether any of it joins the path waits until these 50 are done.

## Basics

What the job is, then the habits that keep one agent from hurting the work.

| | Video | Published | Length | Code |
|---|---|---|---|---|
| 1 | [I Studied Stripe's AI Agents... Vibe Coding Is Already Dead](https://www.youtube.com/watch?v=V5A1IU8VVp4) | 2026-03-02 | 41 min | — |
| 2 | [Top #1 Opportunity for Senior Engineers: Agentic Engineering](https://www.youtube.com/watch?v=2KcITKKJikA) | 2026-05-25 | 26 min | [pi-vs-claude-code](https://github.com/disler/pi-vs-claude-code) |
| 3 | [One Prompt Every AGENTIC Codebase Should Have (For Engineering Teams)](https://www.youtube.com/watch?v=3_mwKbYvbUg) | 2026-01-26 | 23 min | [install-and-maintain](https://github.com/disler/install-and-maintain) |
| 4 | [TOP 2% Engineering: /PLAN 2026](https://www.youtube.com/watch?v=u-SQ0Jsv4mI) | 2025-12-22 | 48 min | — |
| 5 | [The Claude Code Feature Senior Engineers KEEP MISSING](https://www.youtube.com/watch?v=u5GkG71PkR0) | 2026-01-19 | 27 min | [agentic-finance-review](https://github.com/disler/agentic-finance-review) |
| 6 | [Claude Code Task System: ANTI-HYPE Agentic Coding (Advanced)](https://www.youtube.com/watch?v=4_2j5wgt_ds) | 2026-02-02 | 28 min | [claude-code-hooks-mastery](https://github.com/disler/claude-code-hooks-mastery) |
| 7 | [AGENT THREADS. How to SHIP like Boris Cherny. Ralph Wiggum in Claude Code.](https://www.youtube.com/watch?v=-WBHNFAB0OE) | 2026-01-12 | 31 min | [pvolok/mprocs](https://github.com/pvolok/mprocs) (not cloned) |
| 8 | [Claude Code is Amazing... Until It DELETES Production](https://www.youtube.com/watch?v=VqDs46A8pqE) | 2026-01-05 | 22 min | [disler/claude-code-damage-control](https://github.com/disler/claude-code-damage-control) (not cloned) |
| 9 | [MAXIMIZE Your Claude Code Subscription (Without Getting BANNED)](https://www.youtube.com/watch?v=8IDzBRRFnQU) | 2026-04-27 | 24 min | [max-your-cc-sub](https://github.com/disler/max-your-cc-sub) |
| 10 | [Engineers, DELETE the BASH Tool: Agentic Security For Pi Agent and Claude Code](https://www.youtube.com/watch?v=yBcmIoA-vGs) | 2026-05-11 | 31 min | [bash-damage-from-within](https://github.com/disler/bash-damage-from-within) |

## A footing

Skills, one agent you can see and review, then more than one agent.

| | Video | Published | Length | Code |
|---|---|---|---|---|
| 11 | [Mac Mini Agents: OpenClaw is a NIGHTMARE... Use these SKILLS instead](https://www.youtube.com/watch?v=LOazLNQnB80) | 2026-03-09 | 26 min | [mac-mini-agent](https://github.com/disler/mac-mini-agent) |
| 12 | [The Library Meta-Skill: How I Distribute PRIVATE Skills, Agents and Prompts](https://www.youtube.com/watch?v=_vpNQ6IwP9w) | 2026-03-16 | 27 min | [the-library](https://github.com/disler/the-library) |
| 13 | [My 4-Layer Claude Code Playwright CLI Skill  (Agentic Browser Automation)](https://www.youtube.com/watch?v=efctPj6bjCY) | 2026-02-16 | 27 min | [bowser](https://github.com/disler/bowser), [microsoft/playwright-cli](https://github.com/microsoft/playwright-cli) (not cloned) |
| 14 | [The Pi Coding Agent: The ONLY REAL Claude Code COMPETITOR](https://www.youtube.com/watch?v=f8cfH5XX-XU) | 2026-02-23 | 52 min | [pi-vs-claude-code](https://github.com/disler/pi-vs-claude-code) |
| 15 | [Pi Coding Agent Observability: HTML Specs with Gemini 3.5 Flash and GPT Image 2](https://www.youtube.com/watch?v=o4KZH_KSqYQ) | 2026-06-01 | 25 min | [pi-agent-observability](https://github.com/disler/pi-agent-observability), [earendil-works/pi-mono](https://github.com/earendil-works/pi-mono) (not cloned) |
| 16 | [GPT-5.5 VERIFIED Opus 4.7: A Pi Coding Agent That REVIEWS Like YOU](https://www.youtube.com/watch?v=EnXKysJNz_8) | 2026-05-04 | 33 min | [the-verifier-agent](https://github.com/disler/the-verifier-agent) |
| 17 | [FIXING Opus 5: PROOF that Prompt Engineering IS NOT DEAD](https://www.youtube.com/watch?v=S_QdQ1G4GlU) | 2026-08-17 | 34 min | [fixing-smartass-opus-5](https://github.com/disler/fixing-smartass-opus-5) |
| 18 | [PLANS For Fable 5: Rebuilding My /Plan Skill for Mythos Class Models](https://www.youtube.com/watch?v=DzbqeO_diOQ) | 2026-06-22 | 1h 3m | [planf3](https://github.com/disler/planf3) |
| 19 | [Self-Compact Pi Agent: ZERO HYPE Agentic Coding Devlog](https://www.youtube.com/watch?v=3b0U4_02bAE) | 2026-09-21 | 30 min | [self-compact-pi-agent](https://github.com/disler/self-compact-pi-agent) |
| 20 | [Agent Experts: Finally, Agents That ACTUALLY Learn](https://www.youtube.com/watch?v=zTcDwqopvKE) | 2025-12-15 | 19 min | — |
| 21 | [Claude Code Multi-Agent Orchestration with Opus 4.6, Tmux and Agent Sandboxes](https://www.youtube.com/watch?v=RpUTF_U4kiw) | 2026-02-09 | 24 min | [agent-sandbox-skill](https://github.com/disler/agent-sandbox-skill), [claude-code-hooks-multi-agent-observability](https://github.com/disler/claude-code-hooks-multi-agent-observability), [tmux/tmux](https://github.com/tmux/tmux) (not cloned) |
| 22 | [One Agent Is NOT ENOUGH: Agentic Coding BEYOND Claude Code](https://www.youtube.com/watch?v=M30gp1315Y4) | 2026-03-30 | 35 min | — |
| 23 | [Pi to Pi: Two-Way Agent Orchestration with the Pi Coding Agent](https://www.youtube.com/watch?v=PIdETjcXNIk) | 2026-05-18 | 35 min | [pi-vs-claude-code](https://github.com/disler/pi-vs-claude-code) |
| 24 | [Pi CEO Agents. Claude 1M Context. Multi-Agent Teams.](https://www.youtube.com/watch?v=TqjmTZRL31E) | 2026-03-23 | 40 min | — |
| 25 | [My Pi Agent Teams. Claude Code Leak SIGNAL. Harness Engineering](https://www.youtube.com/watch?v=RairMJflUSA) | 2026-04-06 | 32 min | [pi-vs-claude-code](https://github.com/disler/pi-vs-claude-code) |
| 26 | [SEE CMUX SOLVE Multi-Agent Orchestration (Claude Code and Pi Agent)](https://www.youtube.com/watch?v=WAFUMBLOjHo) | 2026-07-06 | 30 min | [learning-cmux-with-agents](https://github.com/disler/learning-cmux-with-agents) |
| 27 | [Are Agent Swarms USEFUL? OpenAI’s GPT-6 Astra SWARM Takeaways](https://www.youtube.com/watch?v=S2sjyokoxeE) | 2026-09-07 | 39 min | — |

## Know the slots

A short block so the model names are familiar. The craft is the surrounding chapters.

| | Video | Published | Length | Code |
|---|---|---|---|---|
| 28 | [Agentic Engineering Benchmarks: How I RANK Astra, Fable 5.1, and Open-Weights](https://www.youtube.com/watch?v=9weiIHy9T_0) | 2026-09-14 | 39 min | — |
| 29 | [Engineers... STOP Picking GPT-5.6 Sol OR Claude Fable 5… FUSE THEM](https://www.youtube.com/watch?v=AQl5Q-0l7FQ) | 2026-07-20 | 26 min | [fusion-harness](https://github.com/disler/fusion-harness) |
| 30 | [Fable 5.2 is CRACKED but THIS goes BEYOND THE MODEL](https://www.youtube.com/watch?v=hYIymEMB9x4) | 2026-11-16 | 27 min | — |
| 31 | [My M5 Max, Gemma 4, MLX LOCAL Stack. (This KILLS MODEL PROVIDERS)](https://www.youtube.com/watch?v=00Y-p62sk0s) | 2026-04-20 | 39 min | [live-bench](https://github.com/disler/live-bench), [ml-explore/mlx-lm](https://github.com/ml-explore/mlx-lm) (not cloned) |
| 32 | [GLM-5.2 vs MiniMax-M3: Opus Has REAL COMPETITION (Model Stacking)](https://www.youtube.com/watch?v=cFYdiynrxpQ) | 2026-06-29 | 26 min | — |
| 33 | [The First UNSHIPPED Model: Claude MYTHOS (Senior Engineer Breakdown)](https://www.youtube.com/watch?v=RvowJ_hmLps) | 2026-04-13 | 36 min | — |
| 34 | [Claude Fable 5 BANNED: The First Model Agentic Engineers DON'T NEED](https://www.youtube.com/watch?v=D1BHGv4gB6c) | 2026-06-15 | 31 min | — |
| 35 | [OpenRouter State Of Models: Jev, Open-Weights, and Tokenomics](https://www.youtube.com/watch?v=8BD6w5wELRo) | 2026-10-05 | 26 min | — |
| 36 | [Is Anthropic STEALING Your Data? (While You PAY FOR IT)](https://www.youtube.com/watch?v=qh4vLlit97I) | 2026-07-27 | 34 min | — |

## Software factories, with the human near the loop

The stance first, then the smallest factory, then scale, then living beside the work.

| | Video | Published | Length | Code |
|---|---|---|---|---|
| 37 | [FORGET Loop Engineering. Agentic Engineering is about THIS](https://www.youtube.com/watch?v=VQy50fuxI34) | 2026-07-13 | 34 min | — |
| 38 | [Agentic Engineering Operating Level: WHERE to FOCUS your AGENTS?](https://www.youtube.com/watch?v=rPWCYB62wvI) | 2026-08-31 | 37 min | — |
| 39 | [My Super Simple Software Factory (For Agentic Engineers)](https://www.youtube.com/watch?v=haUfb1ievTE) | 2026-08-03 | 30 min | [inkwell-agent-sandboxes-and-software-factory](https://github.com/disler/inkwell-agent-sandboxes-and-software-factory) (`.claude/skills/sssf`), [super-simple-software-factory](https://github.com/disler/super-simple-software-factory) (not cloned) |
| 40 | [Engineers… Your Software Factory NEEDS Agent Sandboxes to SCALE (exe.dev)](https://www.youtube.com/watch?v=SEI_qIW4o2c) | 2026-08-10 | 37 min | [inkwell-agent-sandboxes-and-software-factory](https://github.com/disler/inkwell-agent-sandboxes-and-software-factory) |
| 41 | [ZERO to RUNNING Software Factory In 16 Minutes (LIQUID Software)](https://www.youtube.com/watch?v=GRlcm3wmOqs) | 2026-11-09 | 17 min | — |
| 42 | [Tiny Software Factories: Agentic Engineering DONE WRONG](https://www.youtube.com/watch?v=1v7ldJiyH-Y) | 2026-11-02 | 19 min | — |
| 43 | [I Ranked Cloudflare’s Software Factory and Wow… S TIER TOKENOMICS](https://www.youtube.com/watch?v=YG4t7aMY81c) | 2026-06-08 | 42 min | — |
| 44 | [The Meta Software Factory: Advanced Agentic Engineering](https://www.youtube.com/watch?v=PuHDu3Kn8sQ) | 2026-11-23 | 26 min | — |
| 45 | [ELITE Agentic Engineers Are LEAVING THE LOOP... Here’s why](https://www.youtube.com/watch?v=52JX83rGPLc) | 2026-10-26 | 26 min | — |
| 46 | [10 Levels of Jev For Agentic Engineers](https://www.youtube.com/watch?v=_U-O5lYhJ7Q) | 2026-09-28 | 35 min | [ten-levels-of-jev](https://github.com/disler/ten-levels-of-jev) |
| 47 | [Pi Durable PROACTIVE Agents: Jev Triggers My ON-CALL Pi Agent](https://www.youtube.com/watch?v=DNDYYHsypZg) | 2026-10-12 | 35 min | [durable-pi](https://github.com/disler/durable-pi) |
| 48 | [My Jev Pi Durable Agent CURATES News: HYPE, FACT, or SIGNAL](https://www.youtube.com/watch?v=OLqP8jxJ0Wc) | 2026-10-19 | 23 min | [pi-durable-news-agent](https://github.com/disler/pi-durable-news-agent) |
| 49 | [Intelligence EXPLOSION: Harness Engineering with Pi Agent, Deepseek, and Gemini](https://www.youtube.com/watch?v=rqZHR-hRllI) | 2026-08-24 | 28 min | [fusion-harness](https://github.com/disler/fusion-harness) |
| 50 | [The Codebase Singularity: “My agents run my codebase better than I can”](https://www.youtube.com/watch?v=fop_yxV-mPo) | 2025-12-29 | 17 min | — |

## Earlier catalog

These 26 videos are in the mirror index and are not on the current path. Newest first. Frames are not cached for them. Several are model-of-the-week videos from before this curriculum. Whether any of them join the path waits until the 50 above are done.

| | Video | Published | Length | Code |
|---|---|---|---|---|
| 1 | [RAW Agentic Coding: ZERO to Agent SKILL](https://www.youtube.com/watch?v=X2ciJedw2vU) | 2025-12-08 | 50 min | [fork-repository-skill](https://github.com/disler/fork-repository-skill) |
| 2 | [Claude Opus 4.5: The Engineers' Model](https://www.youtube.com/watch?v=3kgx0YxCriM) | 2025-12-01 | 32 min | [agent-sandbox-skill](https://github.com/disler/agent-sandbox-skill) |
| 3 | [I gave Gemini 3 Pro its own computer... it's official, Claude Code has COMPETITION](https://www.youtube.com/watch?v=V5IhsHEHXOg) | 2025-11-24 | 30 min | [agent-sandbox-skill](https://github.com/disler/agent-sandbox-skill) |
| 4 | [E2B Agent Sandboxes: The Space to Place your Claude Agents](https://www.youtube.com/watch?v=1ECn5zrVUB4) | 2025-11-17 | 26 min | [agent-sandboxes](https://github.com/disler/agent-sandboxes) |
| 5 | [Why are top engineers DITCHING MCP Servers? (3 PROVEN Solutions)](https://www.youtube.com/watch?v=OIKTsVjTVJE) | 2025-11-10 | 32 min | [beyond-mcp](https://github.com/disler/beyond-mcp) |
| 6 | [BIG 3 SUPER AGENT: Gemini 2.5 Computer Use, OpenAI Realtime API, Claude Code](https://www.youtube.com/watch?v=Ur3TJm0BckQ) | 2025-10-13 | 32 min | [big-3-super-agent](https://github.com/disler/big-3-super-agent), [claude-code-hooks-multi-agent-observability](https://github.com/disler/claude-code-hooks-multi-agent-observability) |
| 7 | [Agentic Workflows: BEYOND the Chat UI with Claude Code SDK and Gemini Nano Banana](https://www.youtube.com/watch?v=gyjoXC8lzIw) | 2025-09-01 | 25 min | [agentic-drop-zones](https://github.com/disler/agentic-drop-zones) |
| 8 | [Engineers… Claude Code Output Styles Are Here. Don’t Miss This TREND](https://www.youtube.com/watch?v=mJhsWrEv-Go) | 2025-08-18 | 32 min | [claude-code-hooks-mastery](https://github.com/disler/claude-code-hooks-mastery) |
| 9 | [GPT-5 Agentic Coding with Claude Code](https://www.youtube.com/watch?v=tcZ3W8QYirQ) | 2025-08-11 | 38 min | [nano-agent](https://github.com/disler/nano-agent) |
| 10 | [My Claude Code Sub Agents BUILD THEMSELVES](https://www.youtube.com/watch?v=7B2HJr0Y68g) | 2025-07-28 | 31 min | [claude-code-hooks-mastery](https://github.com/disler/claude-code-hooks-mastery), [elevenlabs/elevenlabs-mcp](https://github.com/elevenlabs/elevenlabs-mcp) (not cloned) |
| 11 | [I Can SEE EVERYTHING: Claude Code Hooks for Multi Agent Observability](https://www.youtube.com/watch?v=9ijnN985O_c) | 2025-07-14 | 20 min | [claude-code-hooks-multi-agent-observability](https://github.com/disler/claude-code-hooks-multi-agent-observability), [pi-agent-observability](https://github.com/disler/pi-agent-observability) |
| 12 | [I just BROKE Claude Code: Infinite Agentic Coding GLITCH (Don’t try this at work)](https://www.youtube.com/watch?v=9ipM_vDwflI) | 2025-06-09 | 18 min | [infinite-agentic-loop](https://github.com/disler/infinite-agentic-loop) |
| 13 | [Claude 4 ADVANCED AI Coding: How I PARALLELIZE Claude Code with Git Worktrees](https://www.youtube.com/watch?v=f8RnRuaxee8) | 2025-05-26 | 28 min | [benchy](https://github.com/disler/benchy) |
| 14 | [Voice to Claude Code: SPEAK to SHIP Agentic Coding AI Assistant](https://www.youtube.com/watch?v=LvkZuY7rJOM) | 2025-05-12 | 29 min | [claude-code-is-programmable](https://github.com/disler/claude-code-is-programmable), [KoljaB/RealtimeSTT](https://github.com/KoljaB/RealtimeSTT) (not cloned) |
| 15 | [AI Coding is NOT ENOUGH: Claude Code's NEXT LEVEL Agentic Coding FEATURE](https://www.youtube.com/watch?v=2TIXl2rlA6Q) | 2025-04-28 | 26 min | [claude-code-is-programmable](https://github.com/disler/claude-code-is-programmable) |
| 16 | [Making o3 My CEO. Codex RIPS OFF Claude Code?! SOTA LLM Playbook](https://www.youtube.com/watch?v=LEMLntjfihA) | 2025-04-21 | 29 min | [just-prompt](https://github.com/disler/just-prompt) |
| 17 | [AI Coding DEVLOG: Claude Code has CHANGED Software Engineering](https://www.youtube.com/watch?v=d-SyGA0Avtw) | 2025-03-10 | 32 min | [pocket-pick](https://github.com/disler/pocket-pick), [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) (not cloned), [yamadashy/repomix](https://github.com/yamadashy/repomix) (not cloned) |
| 18 | [Scale your AI Coding IMPACT with Devin, Cursor, Aider and this ONE Pattern](https://www.youtube.com/watch?v=vq-vTsbSSZ0) | 2025-02-24 | 35 min | [single-file-agents](https://github.com/disler/single-file-agents) |
| 19 | [Single File Agents. Python Scripts with Astral UV. AI Coding with Aider Architect](https://www.youtube.com/watch?v=YAIJV48QlXc) | 2025-02-17 | 32 min | [single-file-agents](https://github.com/disler/single-file-agents) |
| 20 | [Gemini 2.0 Flash - Multimodal Structured Extraction](https://www.youtube.com/watch?v=zm0Vo6Di3V8) | 2025-02-11 | 32 min | [single-file-agents](https://github.com/disler/single-file-agents), [hackingthemarkets/gemini-multimodal-structured-extraction](https://github.com/hackingthemarkets/gemini-multimodal-structured-extraction) (not cloned) |
| 21 | [Yup, o3-mini is WORTH your money. Meta Q4 Earnings Prompt. Deepseek and Llama4 Insights](https://www.youtube.com/watch?v=K5xs669ANQo) | 2025-02-03 | 24 min | [benchy](https://github.com/disler/benchy) |
| 22 | [No, Deepseek R1 is NOT "better" than o1 BUT you get 25x COMPUTE](https://www.youtube.com/watch?v=UgSGtBZnwEo) | 2025-01-27 | 31 min | [benchy](https://github.com/disler/benchy) |
| 23 | [o1 Architect: AI Coding LIMIT TESTING to prepare for o3-mini (Aider + Deepseek)](https://www.youtube.com/watch?v=y_ywOVQyafE) | 2025-01-20 | 33 min | [benchy](https://github.com/disler/benchy) |
| 24 | [M4 MAX MacBook Pro BENCHMARKED: Deepseek v3 vs Qwen, Phi-4 and Llama on Ollama](https://www.youtube.com/watch?v=OwUm-4I22QI) | 2025-01-06 | 38 min | [benchy](https://github.com/disler/benchy) |
| 25 | [Best LLM for Parallel Function Calling: 14 LLM, 420 Prompt, 1 Winner Benchmark](https://www.youtube.com/watch?v=ZlljCLhq814) | 2024-11-18 | 23 min | [benchy](https://github.com/disler/benchy) |
| 26 | [Claude 3.5 Haiku are you good bro? LLM Autocomplete Benchmark (Predictive Outputs)](https://www.youtube.com/watch?v=1ObiaSiA8BQ) | 2024-11-11 | 25 min | [benchy](https://github.com/disler/benchy) |

## Where the code lives

His public code is [`github.com/disler`](https://github.com/disler). On Tyler's Mac the read-only mirrors are `/Users/mbp/workspaces/disler/<repo>`.

`super-simple-software-factory` is not cloned. Read the factory in the inkwell checkout at `.claude/skills/sssf`. The standalone repo remains [`disler/super-simple-software-factory`](https://github.com/disler/super-simple-software-factory).

`claude-code-damage-control` is not cloned. It stays uncloned until Tyler has watched that video and asks for the checkout.

`durable-pi` in the mirror is Dan's public repo, for the video that names it. Tyler's fork is archived. Do not clone it and do not look for a second checkout.
