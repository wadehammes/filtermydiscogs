# Maintainer Cursor settings (cost)

Applies to **Cursor Agent in the terminal** (`agent` / `cursor agent`) and the desktop IDE unless noted.

## Terminal Agent (`agent`)

Start from the **repo root** so project config loads:

```bash
cd /path/to/filtermydiscogs
agent
```

### What loads automatically (same as IDE)

| Source | Terminal `agent` |
| ------ | ------------------ |
| **`AGENTS.md`** | Yes |
| **`.cursor/rules/*.mdc`** (`alwaysApply: true`) | Yes |
| **`.cursor/hooks.json`** → **`sessionStart`** (token budget) | Yes — first turn of a **new** session |
| **User Rules** (account) | Yes — keep them **short** (below) |
| **`.cursor/commands/`** | Use **`/handbook-review`**, **`/create-pr`** in the TUI |
| **`.cursor/agents/` reviewers** | IDE / Task-heavy flows — use **`/handbook-review with-reviewers`** sparingly |

This repo’s session-efficiency work targets **`agent`** + IDE; you do **not** need to paste [cheap-session.md](./cheap-session.md) for normal work.

### Model (terminal)

List models: **`agent --list-models`**.

| Work | Suggestion |
| ---- | ---------- |
| Routine edits in this repo | **`composer-2.5`** (default) or another **Fast** / **low** tier — e.g. **`agent --model composer-2.5`** |
| Auth, playback, Prisma, big refactors | Step up one tier for that session only |
| Read-only questions | **`agent --mode ask`** or **`agent --plan`** (no writes) |

In a session: **`/model`** to switch. Avoid **`--continue`** / **`--resume`** when you want a **cheap fresh context** (new stack layer or new feature) — that re-sends long history.

### One-shot / scripts

```bash
agent -p --model composer-2.5 "scoped prompt; paths under src/hooks/foo only"
```

Use **`-p`** only when you need non-interactive output; narrow the prompt like [cheap-session.md](./cheap-session.md) quick-fix block.

### Permissions

Global CLI config: **`~/.cursor/cli-config.json`** (approval mode, allow/deny). Project **`.cursor/cli.json`** can add permission rules only. Tighter deny lists reduce runaway shell/MCP loops.

### Scheduled Cloud Agents

Not the terminal — use [automation-model-tier.md](../automations/automation-model-tier.md) (Digest / Ops / Fix).

## User Rules (account — IDE + terminal)

Long global User Rules are re-sent **every turn** in terminal sessions too. Project rules + **`AGENTS.md`** already encode filtermydiscogs.

Short template (paste in account rules — Cursor settings web/UI where your account syncs rules, or trim via **`/rules`** in `agent`):

```text
filtermydiscogs: follow repo AGENTS.md and handbook routing; token budget is automatic. Create commits or PRs only when I ask; use ./scripts/git-commit.sh for commits. Do not paste or load whole conventions.md or patterns.md.
```

Commit/PR detail: [create-pr/SKILL.md](../skills/create-pr/SKILL.md) — not in User Rules.

## Desktop-only nits

- **Plugins** (e.g. Vercel) may inject extra context in the IDE; terminal **`agent`** is usually leaner.
- Default model picker in the app should still favor **Composer / Fast** for day-to-day work.

## Optional scope prompts

[cheap-session.md](./cheap-session.md) — only when you want to tighten a single task.