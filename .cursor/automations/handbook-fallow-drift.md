# Handbook and Fallow drift (Cursor Automation → Slack)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs handbook and Fallow drift automation (trunk: staging).

Token-efficient session load:
1. Read `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/handbook-fallow-drift.md` — follow **Run path**.
3. Read `.cursor/automations/automation-pr-dedup.md` only before optional fix PR.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions set delivery channel only.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** and compare against **`origin/staging`**.

---

## Run path (token-efficient)

1. **MEMORIES** — Reconcile **`handbook-fallow`** ([MEMORIES.md](./MEMORIES.md), [automation-memories.md](./automation-memories.md)).
2. Run **`/handbook-review full staging snapshot`** via [handbook-review skill](../skills/handbook-review/SKILL.md#full-staging-snapshot) — machine gates only; spawn reviewer subagents **only** if snapshot flags their areas (not all eight by default).
3. `pnpm fallow:audit` — capture new-only summary; do not load full Fallow task map.
4. **Slack message format** — post first.
5. **Optional PR** gates → **automation-pr-dedup** → minimal handbook/spec fix; **llms.md** rows for touched chapters only; MEMORIES row (**Key** = cluster slug) when opening a fix PR.
6. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): keep the snapshot **`/handbook-review`**; also run **`/pre-merge-review`** on any fix-PR branch before treating that PR as ready.

---

Monthly (or post-busy-week) prove **`origin/staging`** at run time passes **`/handbook-review full staging snapshot`**, plus **Fallow new-only** on trunk. Post **Slack first**, then open **at most one** fix PR on **`staging`** when snapshot findings meet the [**optional PR**](#optional-pr-for-fixable-findings) gates.

**Trunk:** `staging`  
**Dates/times:** [maintainer-locale.md](./maintainer-locale.md)

## Goal

Trunk can drift when small automation PRs land without a full `mise run pr-prep`. Surface handbook/spec-pair, convention drift on the **full `staging` tree**, and newly introduced Fallow findings before they block the next human PR.

## Handbook-review (required)

Each run **must** follow [handbook-review/SKILL.md](../skills/handbook-review/SKILL.md) with scope **`full staging snapshot`**:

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

## Workflow

```
1. git fetch origin staging → checkout origin/staging; record STAGING_SHA
2. /handbook-review full staging snapshot (policy in skills/handbook-review/SKILL.md) — capture pass | findings
3. Compose and post Slack digest (include SHA + handbook-review verdict) — **Slack before any PR**
4. Optional PR — only if [gates](#optional-pr-for-fixable-findings) pass (step 5)
5. Append PR link to Slack (edit message or thread reply if the platform allows)
```

## Optional PR for fixable findings

Open a PR **only after** the Slack digest is posted. **Do not** skip Slack to fix first.

### When to open a PR (all required)

| Gate           | Rule                                                                                                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Trigger**    | Scheduled default **`open_pr: true`**; manual dry run **`open_pr: false`** unless trigger says otherwise                                                                                           |
| **Finding**    | Snapshot **failed** a machine gate (`handbook:check`, `lint:all`) **or** handbook-review reports a **fixable** non-negotiable / spec-pair / handbook-sync issue with **one clear root cause**   |
| **Confidence** | High-confidence, **minimal** fix — no product behavior change unless a **failing test** or **`handbook:check`** proves defect                                                                        |
| **Scope**      | **One cluster per PR**: e.g. missing spec pair for one module, one handbook chapter sync, one Biome/handbook guard violation in touched files, one mechanical test convention fix                  |
| **Cap**        | **One PR per run** — remaining findings stay in Slack for maintainer or a later run                                                                                                                  |

### When not to open a PR

- TL;DR 🟢 (snapshot pass)
- **`fallow:audit`** complexity-only findings without a paired handbook violation (report in Slack; use interactive Fallow work later)
- Knip / dead-code deletes, broad refactors, playback/Ask/oauth behavior, Prisma migrations
- Fix needs ambiguous product judgment or would violate TDD without time for a proper spec
- **`open_pr: false`** in trigger

### How to implement the PR (mandatory)

Before editing **`src/`**, read **`docs/handbook/non-negotiables.md`** and route via **`docs/handbook/llms.md`**.

1. **[Check open PRs](./automation-pr-dedup.md)** for the same handbook/spec/Fallow cluster — defer if already covered.
2. **`st view --json`** → **`st checkout staging`** → **`st create fix/handbook-drift-<short-slug>`** (never **`git checkout -b`**)
3. **TDD** when fixing behavior ([conventions.md](../../docs/handbook/conventions.md#non-negotiables-substantive-work-and-agents)); add/update specs for spec-pair or convention fixes
4. Re-run snapshot machine gates on the branch: **`pnpm handbook:check`**, **`pnpm lint:all`**, **`pnpm fallow:audit`**
5. **`./scripts/git-commit.sh`** → gates per [agent-workflow.md → Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) (**`pr-prep`** + **§9** e2e when substantive)
6. Push the automation branch, then **`open_git_pr`** (`base_branch`: **`staging`**) with title/body + assign **`wadehammes`** when permitted ([automation-pr-dedup](./automation-pr-dedup.md#open-or-update-a-pr-automations)); body lists resolved handbook-review findings (paths + handbook links). Do **not** use **`gh pr create`** or **`gh pr edit`**.
7. **Do not** merge

### Slack when a PR was opened

Under **Action**:

```
• <PR URL|Fix PR> — one-line summary (e.g. spec pair for Foo, handbook:check path fix)
```

## Slack message format

Follow [automation-slack-readability.md](./automation-slack-readability.md) at compose time.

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

_Automated — optional **one** fix PR/run when gates pass; large Fallow refactors: interactive agent._
```

## Safety

- **`st`** only for branches; **`./scripts/git-commit.sh`**
- No merge, no push to **`main`**
- No secrets in Slack

## Maintainer setup

| Item     | Action                                                    |
| -------- | --------------------------------------------------------- |
| Schedule | Monthly — e.g. first Sunday 5:00 PM ET (`0 17 1-7 * 0` cron) |
| Slack    | Automation delivery — post digest before optional PR          |
| GitHub   | Automation **open PR** action when **`open_pr: true`**        |

## Trigger context

- **Scheduled:** monthly Slack + optional one fix PR when gates pass (`open_pr: true` default)
- **Manual:** after a large doc/automation sprint