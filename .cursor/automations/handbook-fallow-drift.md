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

Monthly (or post-busy-week) prove **`origin/staging`** at run time passes **`/handbook-review full staging snapshot`**, plus **Fallow new-only** on trunk. Optional **one doc-only PR** when drift is trivial to fix.

**Trunk:** `staging`  
**Dates/times:** [maintainer-locale.md](./maintainer-locale.md)

## Goal

Trunk can drift when small automation PRs land without a full `mise run pr-prep`. Surface handbook/spec-pair, convention drift on the **full `staging` tree**, and newly introduced Fallow findings before they block the next human PR.

## Handbook-review (required)

Each run **must** follow [handbook-review.md](../commands/handbook-review.md) with arguments:

```text
full staging snapshot
```

That mode checks out **`origin/staging`**, runs **`pnpm handbook:check`**, **`pnpm lint:all`**, and **`pnpm fallow:audit`**, then performs the handbook-review workflow on the §1 **Keep** trees at that SHA (see command file — **Full staging snapshot**).

**Pass for this automation:** handbook-review reports **clean** (machine gates green; no non-negotiable violations on scoped `src/` / test paths). 🟡 is allowed only for **process** findings (handbook prose stale, no `src/` defect).

Do **not** substitute a feature-branch **`/handbook-review`** with no arguments — that diffs a stack layer and is **out of scope** for this job.

If checkout is read-only, run machine gates and review against the fetched **`origin/staging`** tree; note limitation in **Gaps**.

## Commands (snapshot SHA)

```bash
git fetch origin staging
git checkout origin/staging    # detached OK; record STAGING_SHA=$(git rev-parse --short HEAD)
pnpm handbook:check
pnpm lint:all
pnpm fallow:audit
# Then complete handbook-review §2–§5 per "full staging snapshot"
```

Writable checkout may use **`git checkout staging && git pull --ff-only origin staging`** instead of detached **`origin/staging`**.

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
1. git fetch origin staging → checkout origin/staging; record STAGING_SHA
2. /handbook-review full staging snapshot (policy in commands/handbook-review.md) — capture pass | findings
3. Slack digest (include SHA + handbook-review verdict)
4. Optional doc-only PR if only mechanical handbook/automation markdown drift (never src/ fixes)
```

## Slack message format

```
*FilterMyDiscogs — handbook / Fallow drift*
_{Weekday, Month D, YYYY}_ · `staging` @ `{STAGING_SHA}`

*TL;DR*
{🟢 clean | 🟡 advisory | 🔴 act} — one sentence (includes `/handbook-review full staging snapshot`)

*Machine gates*
• `handbook:check`: {pass | fail — first 5 lines}
• `lint:all`: {pass | fail — first line}
• Fallow new-only: {pass | N — top 3 file:line}

*Handbook-review (full staging snapshot)*
• {pass | N findings — top 5 with path:line + handbook link; no stack traces}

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