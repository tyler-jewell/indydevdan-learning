# Agents

The goal of this repo is Tyler's. He is a full-stack developer and an agentic-system developer. He watches IndyDevDan to learn the system, then slowly builds his own. The result stays tightly coupled to IndyDevDan's principles and is tailored to Tyler: a personal agentic system he uses to build and maintain Flag Seeker, his production app, and to work on other ideas. It leans hard on local models.

Read [README.md](README.md) before you fetch anything. The README is the curriculum. This file is how you work.

## What this repo is

This repo holds the learning index and, as they are earned, the skills in `.agents/skills`. It does not vendor IndyDevDan's source and it does not store video files.

His code stays in the mirrors. His videos stay on YouTube. A skill in this repo is Tyler's extraction of a principle, written so an agent can apply it to Flag Seeker or to another idea of his, preferably with a local model.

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

Do not confuse the two durable-pi trees:

- `/Users/mbp/workspaces/disler/durable-pi` is his public repo.
- `/Users/mbp/workspaces/durable-pi` is Tyler's fork, hundreds of commits ahead, with local edits. Leave it alone unless the task is explicitly about that fork.

Flag Seeker is `/Users/mbp/workspaces/flagseeker` (`github.com/Flag-Seeker/flagseeker`). That is the production app. Study Dan's code to serve it. Do not copy a pattern across until you can say which Flag Seeker path it changes.

Repos with no indexed video, still useful as code: `agentic-coding-tool-eval`, `aider-mcp-server`, `quick-data-mcp`.

## Reviewing a checkout

Stay read-only in the mirror.

Read the README, then the skill or agent entrypoint the video is about, then the smallest example that runs. Prefer his `SKILL.md`, prompts, hooks, and sandbox setup over a model comparison.

Write down, for this repo, only what transfers:

- the principle, in a few sentences
- the file in his repo that shows it
- what Tyler would change for Flag Seeker, for another idea, or for a local model

Keep model-of-the-week rankings and tokenomics as a note on which slot a model occupies. The "Know the slots" chapter in the README is that note. The architecture is the basics, the footing, and the factories.

Do not open a pull request on `disler` unless Tyler asks. Do not paste his skill trees into `.agents/skills`. A skill here is a new, short contract for Tyler's system.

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

There is no YouTube skill in `.agents/skills` yet. Until one exists, the command above is the contract. The first skill to add is a thin wrapper around this extractor: cache metadata, cache frames, search, and refuse a full video download.

## Skills in this repo

Each skill is a directory:

```
.agents/skills/<skill-name>/SKILL.md
```

`SKILL.md` starts with `name` and `description`. The description says when to use it. The body is the steps an agent can run.

A skill earns that directory only when all three are true:

1. Tyler has watched the source video, or has asked you to prepare the skill from a video he named.
2. You have read the matching checkout, when one exists.
3. The skill helps him build or maintain Flag Seeker, pursue another idea, or run the work on a local model.

Keep the skill specific. Name the IndyDevDan repo and video it came from. Say what was changed so it fits his system. Local models are the default compute. A hosted model is a slot you justify, not the starting point.

## Leave alone

- Commits, branches, and pushes inside `/Users/mbp/workspaces/disler`.
- Resetting `/Users/mbp/workspaces/durable-pi` onto his public repo.
- Downloading video files. Frames and metadata are the cache.
- Making the private playlist public, or adding his unrelated channel uploads to it.
- Secrets, tokens, `.env` files, and Flag Seeker credentials. They do not belong in this repo.
