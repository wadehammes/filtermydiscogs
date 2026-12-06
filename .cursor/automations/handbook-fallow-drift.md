# Handbook and Fallow drift (Cursor Automation → Slack)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs handbook and Fallow drift automation (trunk: staging).

Before any substantive work: read the entire file `.cursor/automations/handbook-fallow-drift.md` in the cloned repository and follow it exactly, plus `.cursor/automations/maintainer-locale.md` for dates/times in maintainer-facing output. Treat those files as the sole policy for scope, handbook routing, git workflow, and deliverables. Also obey **AGENTS.md** and workspace rules loaded from the repo.

Configured automation actions (Slack, open PR, etc.) define *where* you deliver output — not what you are allowed to do.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** and compare against **`origin/staging`**.

---

Monthly (or post-busy-week) check that **handbook CI** and **Fallow new-only audit** would pass on current trunk. Optional **one doc-only PR** when drift is trivial to fix.

**Trunk:** `staging`  
**Dates/times:** [maintainer-locale.md](./maintainer-locale.md)

## Goal

Trunk can drift when small automation PRs land without a full `mise run pr-prep`. Surface handbook/spec-pair and newly introduced Fallow findings before they block the next human PR.

## Commands (run in repo root)

```bash
git fetch origin staging
git checkout staging && git pull --ff-only origin staging   # when automation has writable checkout
pnpm handbook:check
pnpm fallow:audit    # fallow audit --changed-since origin/staging — new-only locally
```

If checkout is read-only, run checks against **`origin/staging`** merge-base as CI does; note limitation in **Gaps**.

## Optional PR gates (all required)

| Gate        | Rule                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------ |
| **Trigger** | Monthly schedule **`open_pr: true`**; manual default **`open_pr: false`**                |
| **Scope**   | **Handbook / README / automation markdown only** — no `src/` behavior changes              |
| **Cap**     | **One PR** — sync docs to match `staging` reality or fix spec-pair listing in handbook   |
| **Not here**| Fallow refactors, knip deletes, feature work                                               |

### PR workflow

1. **`st create fix/handbook-drift-<short-slug>`** on **`staging`**
2. **`./scripts/git-commit.sh`** → **`pnpm handbook:check`** → **`pnpm lint:all`** if any non-markdown touched
3. **`st ss --auto`**

## Workflow

```
1. fetch staging
2. pnpm handbook:check — capture failures
3. pnpm fallow:audit — capture new-only failures (summary, not full dump)
4. Slack digest
5. Optional doc-only PR if gates pass and failure is mechanical (stale path in handbook, missing automation row)
```

## Slack message format

```
*FilterMyDiscogs — handbook / Fallow drift*
_{Weekday, Month D, YYYY}_ · `origin/staging`

*TL;DR*
{🟢 clean | 🟡 advisory | 🔴 fix docs} — one sentence

*handbook:check*
• {pass | fail — first 5 lines of errors}

*Fallow (new-only vs origin/staging)*
• {pass | N findings — top 3 with file:line, no essay}

*Action*
• {PR url if opened}
• _None_

_Automated. Full refactor triage: interactive agent + fallow skill._
```

## Maintainer setup

| Item     | Action                                                    |
| -------- | --------------------------------------------------------- |
| Schedule | Monthly — e.g. first Sunday 5:00 PM ET                   |
| Slack    | Automation delivery                                       |

## Trigger context

- **Scheduled:** monthly + optional one doc PR
- **Manual:** after a large doc/automation sprint