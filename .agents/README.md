# .agents

The harness layout. This directory is the one place the harness's parts live; every coding harness reads it through its own config, with no glue code.

| Directory | Holds |
|---|---|
| `skills/` | Skills, one directory each with a `SKILL.md`. Empty until the harness adds the first one itself. |
| `agents/` | Agent definitions, one `.md` file each: a system prompt, a short tool list, a model name. Page agents are `page-<id>.md`. |
| `mcp/` | MCP servers, one directory each, plus `mcp.json` listing them. The first is `workbench`, which runs isolated work in Apple containers. |
| `lsp/` | Language server settings. Empty until a task needs one. |
| `rules/` | Rule files checked before an agent action runs: deny, ask, and protected-path tiers. Rules are data, not code. |
| `evals/` | Eval cases that score agents and models. Dogfood tasks become cases here. |

Claude Code loads this directory as the plugin `tyler-harness` (see `.claude/settings.json`). Pi reads `skills/` natively.
