# Agents

Tyler watches IndyDevDan, human first. An agent helps after that. This repo is where he documents that learning and develops his own system: software that builds software.

Read [README.md](README.md) before you fetch anything. The README is the curriculum and the objective. This file is how you work.

## What this repo is

Three jobs, all in this repo:

1. Document IndyDevDan and learn him. Tyler watches the video. Then an agent helps develop the system from what he watched.
2. Decide what Tyler's harness will be and what it will use, and what it will not. Index the transcript items and the repos on that video's workbook page. A thing can be real and indexed, and still be something the harness will not do.
3. Keep a workbook page for every video. The page shows frames for the high-level concepts. Once a concept is implemented, the page is where Tyler tries it. He flips back and forth. The workbook is the frontend he uses to track the learning and to grow confidence in the system. Pages are added when he asks. The workbook changes as the harness changes.

Decided for the harness:

- Cloudflare carries almost all of the infra, the workflows, and the model serving.
- A tunnel reaches the hosts that serve local LLMs, MCPs, and decision models.
- Cloudflare AI Gateway models are welcome, especially on the free tier, and especially during development.

Any other tool, model, or pattern from a video stays unmarked until that video's page says the harness will use it, will not use it, or has not decided.

His code stays in the mirrors. His videos stay on YouTube. This repo does not vendor his source and does not store video files. Frames and transcripts stay in the mirror. A workbook page points at them. The index on a page names the item. It does not paste the transcript.

Edits for this learning stay in this repo.

## Commits

Commit often. Each commit covers one or two files. When this repo has checks, run them, then commit. Push the commit to `main`, and keep `main` even with what is committed. A straight push to `main` is allowed. A force-push to `main` is allowed.

## Finding his repos

Source of truth: [`github.com/disler`](https://github.com/disler).

On Tyler's Mac the mirrors are one directory per repo:

```
/Users/mbp/workspaces/disler/<repo>
```

Match a video to code in this order:

1. The Code column in the README. A linked name is a local checkout. A link marked "not cloned" is a GitHub repo from the video description that was left uncloned on purpose.
2. The mirror catalog `/Users/mbp/workspaces/disler/media/youtube/index.json`. Each video has `repos` (local checkouts) and `github_repos` (owner/name strings).
3. The checkout's own `README.md`. The extractor also discovers videos from those READMEs.

The disler root is not a git repository. Each child checkout tracks `origin/main`. Pull inside the child to update it. Do not commit, branch, or push there.

`durable-pi` under the mirror is Dan's public repo, for the video that names it. Tyler's fork is archived. Do not clone it and do not look for a second checkout.

Repos with no indexed video, still useful as code: `agentic-coding-tool-eval`, `aider-mcp-server`, `quick-data-mcp`.

## Reviewing a checkout

Stay read-only in the mirror.

Read the README, then the skill or agent entrypoint the video is about, then the smallest example that runs. Prefer his `SKILL.md`, prompts, hooks, and sandbox setup over a model comparison.

When Tyler asks for that video's workbook page, write:

- the concept, in a few sentences
- the file in his repo that shows it
- the repos and transcript items, each marked will use, will not use, or not yet decided

Keep model-of-the-week rankings and tokenomics as a note on which slot a model occupies. The "Know the slots" chapter in the README is that note. The architecture is the basics, the footing, and the factories.

Do not open a pull request on `disler` unless Tyler asks. Do not paste his skill trees into this repo.

## YouTube metadata and frames

The extractor is one file, run from the mirror root with Homebrew Bun:

```bash
cd /Users/mbp/workspaces/disler
/opt/homebrew/bin/bun media/youtube.js --help
```

It shells out to `yt-dlp` and `ffmpeg`. It installs nothing. It does not download the video file. It does not commit.

Cache metadata for one video, or reuse the JSON if it is already there:

```bash
/opt/homebrew/bin/bun media/youtube.js 'https://youtu.be/V5A1IU8VVp4'
```

Fetch again:

```bash
/opt/homebrew/bin/bun media/youtube.js --refresh 'https://youtu.be/V5A1IU8VVp4'
```

Cache storyboard frames (a JPEG when the picture changes, about one sample every few seconds):

```bash
/opt/homebrew/bin/bun media/youtube.js --frames --concurrency 5 V5A1IU8VVp4
/opt/homebrew/bin/bun media/youtube.js --at 12:05 V5A1IU8VVp4
```

Search the catalog offline:

```bash
/opt/homebrew/bin/bun media/youtube.js --search 'software factory'
```

Pull new uploads over 4 minutes, and videos cited from checkout READMEs:

```bash
/opt/homebrew/bin/bun media/youtube.js --from-channel --since 2025-11-28
/opt/homebrew/bin/bun media/youtube.js --from-readmes
```

`yt-dlp` exit 101 from `--from-channel` is the date window ending, not a failed fetch.

Outputs, all under the mirror:

| Path | What it is |
|---|---|
| `media/youtube/<id>.json` | Full record, including the transcript |
| `media/youtube/index.json` | Catalog without the transcript body |
| `media/youtube/cache/<id>/frames.json` | Timestamp index of unique frames |
| `media/youtube/cache/<id>/frames/` | JPEG for each picture change |
| `README.md` between the `youtube-index` markers | Date-ordered tables |

An id that starts with `-` is a normal argument. Pass it as its own argv element.

After a refresh, update facts in this repo's README (a new repo link, a corrected date) without reshuffling the learning order. Tyler owns the order. The mirror README stays the date-ordered catalog. Do not copy transcripts or JPEGs into this repo.

The commands above are the contract. A skill that wraps the extractor waits until the harness is mature enough to add it. The harness adds it, in this repo. Do not add that skill before then.

## Viewing the workbook

Serve local pages through [portless](https://github.com/vercel-labs/portless), never a bare port. Tyler and agents use the same named URL.

Start the workbook server from the workspaces root, so the pages can reach the frame cache in the sibling `disler` mirror:

```bash
cd /Users/mbp/workspaces && portless workbook /opt/homebrew/bin/bun indydevdan-learning/workbook/serve.mjs
```

The core is then at `https://workbook.localhost/indydevdan-learning/workbook/core.html`. `portless list` shows whether it is up. The server is read-only except for one file: Tyler's decision choices, saved to `workbook/data/choices.json`. Commit that file when Tyler has made choices. A page opened from disk also works, but it cannot play videos or save choices to the repo.

Leave the server running when you finish, so the URL you hand Tyler keeps working. Do not stop a route you did not start.

## Workbook data and the check

The workbook renders from `workbook/data/`: `curriculum.json` (the 50 videos), `decisions.json` (the one registry), `principles.json` (Tyler's Agentic System Core Principles), `videos/NN.json` (one per video), and `choices.json` (Tyler's choices). Run the check before every commit that touches them:

```bash
/opt/homebrew/bin/bun workbook/build.mjs --check   # validate only
/opt/homebrew/bin/bun workbook/build.mjs           # validate, then write data.js and the page shells
```

A decision is made once, in the video that raises it. Later videos revisit it or challenge it. The check refuses duplicate decision keys, two will-use answers in one either-or slot, implementations that build on later ones, and demo flows that do not play to completion.

## Skills

Do not add a skill yet. `.agents/skills` stays empty until the harness is mature enough to add one itself, in this repo.

When a skill lands, it is a directory:

```
.agents/skills/<skill-name>/SKILL.md
```

`SKILL.md` starts with `name` and `description`. The description says when to use it. The body is the steps an agent can run. Name the IndyDevDan repo and video it came from. Say what was changed so it fits the harness.

## Leave alone

- Commits, branches, and pushes inside `/Users/mbp/workspaces/disler`.
- Tyler's archived `durable-pi` fork. Do not clone it.
- Downloading video files. Frames and metadata are the cache.
- Making the private playlist public, or adding his unrelated channel uploads to it.
- Secrets, tokens, and `.env` files.
- Edits outside this repo, unless Tyler asks.
