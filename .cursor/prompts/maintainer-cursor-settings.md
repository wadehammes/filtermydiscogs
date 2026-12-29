# Maintainer agent settings (cost)

For **Herdr** running **Cursor Agent** (`agent`) in a repo pane — not the Cursor editor app.

## How your setup works

| Piece | What it is |
| ----- | ---------- |
| **Herdr** | The desktop app (spaces, tabs, terminals). Config: `~/.config/herdr-app/` (look, keys, layouts). |
| **Cursor `agent`** | The coding agent inside a Herdr terminal pane. |
| **`filtermydiscogs`** | Project instructions: **`AGENTS.md`**, **`.cursor/rules/`**, **`.cursor/hooks.json`** in the repo. |

**You do not configure agent instructions in Herdr Settings.** Open a pane whose folder is **`filtermydiscogs`** and start Cursor agent there — the repo supplies the rules.

Token budget is **automatic** in that repo ([`session-handbook-routing.sh`](../hooks/session-handbook-routing.sh) on **sessionStart**). No paste required.

## What you actually control

### 1. Repo folder on the pane

The agent must run with **cwd = repo root** (`…/filtermydiscogs`). Otherwise project hooks and rules may not load.

### 2. Model (inside the agent TUI)

```bash
agent --list-models          # once, in a shell
```

In the agent session: **`/model`** — routine work stays on **Composer 2.5** only. New Herdr tab / new agent session when you change task or stack layer (avoid **`--continue`** on huge threads). The repo **`preCompact`** / **`beforeSubmitPrompt`** hooks (`session-thread-balloon.sh`) warn when context or message count is high — treat that as “start a new session.”

**Cloud Agents** (mobile, desktop cloud tasks, **Automations**): model is **not** in `environment.json`. Set **Cloud Agents → default model** and **each Automation → Composer 2.5** — [automation-model-tier.md](../automations/automation-model-tier.md).

### 3. Git gates (Herdr does not run Cursor **stop** hooks)

Cursor’s **`stop`** hook (`lint:all` nudges, etc.) often **does not run** from Herdr panes. Before **`st ss --auto`** or push:

```bash
git config core.hooksPath .githooks   # once per clone — see [.githooks/README.md](../../.githooks/README.md)
source scripts/dev-shell-aliases.sh  # optional
fmd_prep                               # or mise run prep-push / mise run pr-prep
```

### 4. “User Rules” (optional — **not in Herdr**)

**Ignore this unless you care.** Extra global instructions live on your **Cursor account** (synced into `agent` sessions). There is **no** “User Rules” screen in Herdr.

To shorten them you’d use the **Cursor editor app** once (**Customize → Rules → User Rules**) or leave them — **filtermydiscogs** already loads everything important from the repo.

### 5. Herdr vs project hooks

- **Repo** [`.cursor/hooks.json`](../hooks.json) — handbook token budget, git safety, stop checks (stop may not fire in Herdr).
- **`~/.cursor/hooks.json`** — Herdr session reporting only (`~/.cursor/herdr-agent-state.sh`); does not replace repo hooks.

### 6. CLI permissions (optional)

`~/.cursor/cli-config.json` or **`/config`** inside `agent` — shell/MCP allowlists, not handbook content.

### 7. Vercel Next.js global skills (once per machine)

Official workflow skills live under **`~/.agents/skills/`** (not committed). Repo router: [`.cursor/skills/nextjs-agent-skills/SKILL.md`](../skills/nextjs-agent-skills/SKILL.md) — **llms.md** points agents there for App Router / bundle / runtime verify work.

```bash
mise run agent-skills-install   # or: bash scripts/install-vercel-agent-skills.sh
npx skills ls -g
```

Skills CLI may flag Snyk audits (e.g. **next-bundle-optimizer**). Read the linked **skills.sh** security page before first use; handbook + project skills still win over generic Tailwind or repo-forbidden patterns.

**Everyday:** agents load **one** global skill via the router table (not all six). Typecheck is **`pnpm lint:all`** / **`tsc --strict`** — no separate `auto-type-checking` skill.

## Optional

Scope tightening: [cheap-session.md](./cheap-session.md). Cloud schedulers: [automation-model-tier.md](../automations/automation-model-tier.md) (**Composer 2.5** on each automation in Cursor UI).