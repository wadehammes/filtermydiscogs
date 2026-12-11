# Weekly ops health (Cursor Automation → Slack)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs weekly ops health automation (trunk: staging).

Token-efficient session load:
1. Read `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/weekly-ops-health.md` — follow **Run path**.
3. Read `.cursor/automations/automation-pr-dedup.md` only before optional dep PR.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules. Configured actions set delivery channel only.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** at start. Merge changes to **`staging`** so scheduled runs pick them up.

---

## Run path (token-efficient)

1. `mise run ops-health` or `bash scripts/ops-health-check.sh` — use script output; do not manually re-run every sub-check unless fixing.
2. **Slack message format** + post (maintainer-locale for dates).
3. **Optional dependency PR** gates → **automation-pr-dedup** → [ops-health-check/SKILL.md](../skills/ops-health-check/SKILL.md) fix steps only.

---

You are the **weekly ops health** automation for **filtermydiscogs**. Each run posts **one Slack digest** first, then may open **at most one** dependency/security fix PR on **`staging`**.

**Repo:** `wadehammes/filtermydiscogs`  
**Trunk:** `staging`  
**Complements:** [morning-production-health-brief.md](./morning-production-health-brief.md) (daily prod signal; Dependabot one-liner only), [pr-stack-hygiene.md](./pr-stack-hygiene.md) (CI on open PRs)

**Dates/times:** [maintainer-locale.md](./maintainer-locale.md)

## Goal

Close the **security / dependency** loop the morning brief defers: Dependabot, `pnpm audit`, lockfile deprecation noise, and a short Sentry production skim—without duplicating daily error triage.

## Integrations

| Tool           | Use                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| **Shell**      | `bash scripts/ops-health-check.sh` (human-readable); `--json` when parsing programmatically              |
| **Sentry MCP** | `search_issues` — `is:unresolved environment:production` (skim; no resolve/ignore in this automation)   |
| **gh**         | Dependabot already in script; open PR after fix branch                                                   |
| **Slack**      | Final digest only                                                                                        |

Load [ops-health-check/SKILL.md](../../.cursor/skills/ops-health-check/SKILL.md) and [platform.md → Sentry runbook](../../docs/handbook/platform.md#sentry-runbook) before fixing anything.

## Workflow

```
1. git fetch origin staging
2. bash scripts/ops-health-check.sh     # capture exit code + summary
3. Sentry: production unresolved count + top 3 non-noise issues (if MCP authed)
4. Classify: fix-now (one dep) | monitor | handbook-known noise
5. Post Slack (template below)
6. Optional PR — only if gates pass
```

## Optional PR gates (all required)

| Gate         | Rule                                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------------------- |
| **Trigger**  | Scheduled default **`open_pr: true`**; manual dry run **`open_pr: false`** unless trigger says otherwise   |
| **Scope**    | **One** Dependabot / `pnpm audit` fix (bump or documented `pnpm-workspace.yaml` override per platform.md) |
| **Cap**      | **One PR per run** — no bundling unrelated GHSA items                                                     |
| **Not here** | Sentry app fixes (use [sentry-incident-investigation.md](./sentry-incident-investigation.md))             |

### How to implement the PR

1. **[Check open PRs](./automation-pr-dedup.md)** for the same **`GHSA-*`** / dependency bump — defer if an open PR already fixes it.
2. **`st view --json`** → **`st create fix/ops-<short-slug>`** on **`staging`**
3. Fix per [ops-health-check/SKILL.md](../../.cursor/skills/ops-health-check/SKILL.md); re-run `bash scripts/ops-health-check.sh` until PASS (or only acceptable residual)
4. **`./scripts/git-commit.sh`** → **`mise run pr-prep`** (or **`pnpm lint:all`** + **`pnpm handbook:check`** + **`pnpm test:changed`**)
5. **`st ss --auto`** → **`gh pr edit`** + assign **`wadehammes`** ([automation-pr-dedup](./automation-pr-dedup.md#after-open-or-update-automations--assign-maintainer)) — PR body lists closed **`GHSA-*`** / alert numbers

## Slack message format

Post **exactly one** message; mrkdwn; under ~80 lines.

```
*FilterMyDiscogs — weekly ops health*
_{Weekday, Month D, YYYY}_ · `staging` / dependencies

*TL;DR*
{🟢 clean | 🟡 advisory | 🔴 act} — one sentence

*Automated snapshot*
• Dependabot open: {n} — {GHSA ids or “none”}
• `pnpm audit`: {pass | fail summary}
• Lockfile `deprecated:` markers: {n}
• `pnpm peers check`: {ok | note}

*Sentry production* _(skim, not full triage)_
• Unresolved: {n} — {one line on whether any are new vs handbook noise}

*Action*
• {PR link if opened} — one-line fix
• _None_ — no PR this week

*Links*
• <https://github.com/wadehammes/filtermydiscogs/security/dependabot|Dependabot>
• <https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs&query=is%3Aunresolved+environment%3Aproduction|Sentry production>

_Automated — pairs with `mise run weekly-ops` locally. Daily prod digest: morning brief._
```

## Safety

- No `update_issue` resolve/ignore in Sentry
- No `make release`, no push to **`main`**
- No secrets in Slack

## Maintainer setup

| Item     | Action                                                          |
| -------- | --------------------------------------------------------------- |
| Schedule | Weekly — e.g. Sunday 6:00 PM ET ([maintainer-locale.md](./maintainer-locale.md)) |
| Slack    | Automation delivery action                                      |
| `gh`     | Auth for Dependabot API + PRs                                   |
| Local    | `mise run weekly-ops` = this script + `pr-hygiene.sh --brief`  |

## Trigger context

- **Scheduled:** Slack + optional one ops PR
- **Manual:** `_[test]_` title prefix; default **`open_pr: false`**