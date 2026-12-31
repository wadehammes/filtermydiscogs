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

1. **MEMORIES** — Reconcile **`weekly-ops`** ([MEMORIES.md](./MEMORIES.md), [automation-memories.md](./automation-memories.md)); skip GHSAs with **`open`** rows.
2. `mise run ops-health` or `bash scripts/ops-health-check.sh` — use script output; do not manually re-run every sub-check unless fixing.
3. **Slack message format** + post (maintainer-locale for dates).
4. Per PR slot (up to **`max_prs`**, default **3**): **automation-pr-dedup** → stack workflow → [ops-health-check/SKILL.md](../skills/ops-health-check/SKILL.md) fix steps for **one** GHSA each; add **`weekly-ops`** MEMORIES row (**Key** = `GHSA-*`) in the same commit.
5. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** before finishing.

---

You are the **weekly ops health** automation for **filtermydiscogs**. Each run posts **one Slack digest** first, then may open up to **`max_prs`** dependency/security fix PRs (default **3**) as **one GitHub stack** into **`staging`**.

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
4. Classify: fix-now (rank deps) | monitor | handbook-known noise
5. Post Slack (template below)
6. Optional PR stack — up to **`max_prs`** layers when gates pass (one GHSA per layer)
```

## Optional PR gates (all required)

| Gate         | Rule                                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------------------- |
| **Trigger**  | Scheduled default **`open_pr: true`**; manual dry run **`open_pr: false`** unless trigger says otherwise   |
| **Scope**    | **One** Dependabot / `pnpm audit` fix **per PR layer** (bump or documented `pnpm-workspace.yaml` override per platform.md) |
| **Cap**      | Up to **`max_prs`** layers per run (default **3**) — **stacked**; no bundling unrelated GHSAs in one commit |
| **Not here** | Sentry app fixes (use [sentry-incident-investigation.md](./sentry-incident-investigation.md))             |

### How to implement PRs (stack when >1)

Follow [automation-pr-dedup → Multi-PR stack](./automation-pr-dedup.md#multi-pr-runs-stack-in-one-chain). For each fix slot until **`max_prs`** or no more ranked GHSAs:

1. **[Check open PRs](./automation-pr-dedup.md)** for the same **`GHSA-*`** — defer slot if already covered.
2. **Branch:** slot #1 → `st checkout staging` → `st init fix/ops-<short-slug>`; slot #2+ → **`st add fix/ops-<short-slug>`** (do not return to **`staging`** between slots).
3. Fix **one** advisory per layer per [ops-health-check/SKILL.md](../../.cursor/skills/ops-health-check/SKILL.md); re-run `bash scripts/ops-health-check.sh` when the script gate applies to that bump.
4. **`./scripts/git-commit.sh`** → [agent-workflow.md → Verification loops](../../docs/handbook/agent-workflow.md#verification-loops-canonical) (**`mise run pr-prep`** or **`pnpm lint:all`** + **`pnpm handbook:check`** + **`pnpm test:changed`**; **§9** **`pnpm test:e2e`** when substantive, or **`subscribe_github_ci`** + documented deferral when Playwright unavailable)
5. Push the layer branch, then **`open_git_pr`** (`base_branch`: **`staging`**) + assign **`wadehammes`** when permitted — PR body lists **`GHSA-*`** / alert numbers for **that** layer ([automation-pr-dedup](./automation-pr-dedup.md#open-or-update-a-pr-automations)). Do **not** use **`gh pr create`** or **`gh pr edit`**.
6. Record PR URL; continue to next GHSA or stop at **`max_prs`**.

Run summary: list the stack (`st print-stack-list -c` when ≥2 PRs).

## Slack message format

Follow [automation-slack-readability.md](./automation-slack-readability.md) at compose time. Post **exactly one** message; mrkdwn; under ~80 lines.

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
• {PR link(s) if opened — stack when >1} — one line per fix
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

| Item         | Action                                                                 |
| ------------ | ---------------------------------------------------------------------- |
| Trigger JSON | Scheduled: `{"open_pr": true, "max_prs": 3}` ([automation-trigger-scope.md](./automation-trigger-scope.md)) |
| Schedule     | Weekly — e.g. Sunday 6:00 PM ET ([maintainer-locale.md](./maintainer-locale.md)) |
| Slack    | Automation delivery action                                      |
| `gh`     | PRs use default `gh` auth. Dependabot listing uses Cloud secret **`DEPENDABOT_GITHUB_TOKEN`** when set ([platform.md → Cursor automation secrets](../../docs/handbook/platform.md#cursor-automation-secrets)). |
| Local    | `mise run weekly-ops` = this script + `pr-hygiene.sh --brief`  |

## Trigger context

- **Scheduled:** Slack + up to **`max_prs`** stacked ops PRs (default **3**); pin **`max_prs`** in trigger JSON
- **Manual:** `_[test]_` title prefix; default **`open_pr: false`**