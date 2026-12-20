# Sentry incident — output templates

**Runbook:** [sentry-incident-investigation.md](../sentry-incident-investigation.md)

Hand off in two places: the **GitHub PR** (when you open one) and the **automation run’s final message** (always). We do not use Slack.

**Pick one template.** Lead with **TL;DR** so a manual Sentry resolve does not read like an active incident.

## Resolved or ignored — acknowledgment (default for manual resolve)

Use when **any** of these is true (check `get_sentry_resource` first):

- Issue status is **resolved** or **ignored** and the trigger is a **maintainer resolve/ignore** in Sentry (not a regression alert).
- Trigger body notes **resolved** / **no PR** / maintainer closed the issue.
- Investigation confirms **no open production defect** (feedback-only, already fixed on `main`/`staging`, no `src/` stack).

**Target length: ≤12 lines** in the run UI. Do **not** dump hypotheses, handbook essays, or long PR archaeology unless the user asked for a deep dive (`force_investigation` in trigger).

```markdown
## Sentry — resolved, no action

**TL;DR:** 🟢 **Nothing broken.** You closed **FMD-NEXTJS-X** — **no PR** this run.

**Issue:** <url|FMD-NEXTJS-X> — _short title_
**Trigger:** Resolved in Sentry at {ET} _(or: ignored with reason)_

**One line:** <why close is reasonable — e.g. historical feedback, fix already shipped #NNN, handbook noise>

**PR:** _None_
**Follow-up:** _None required_ — or one optional bullet max
```

Skip **Severity & metadata**, **Root cause (historical)**, **What we know** blocks unless `force_investigation: true` in the trigger.

## If fixed — open a PR and finish the run summary

Put technical detail in the PR body (`open_git_pr` per [automation-pr-dedup](../automation-pr-dedup.md#open-or-update-a-pr-automations)). Run summary stays short:

```markdown
## Sentry fix — filtermydiscogs

**TL;DR:** 🔧 PR opened for **FMD-NEXTJS-X** — <one-line fix>

**Issue(s):** FMD-NEXTJS-… — <title>
**Sentry:** <issue URL>
**Impact:** production | users: N | user.visible | api.route

**Root cause:** <one line>

**PR:** <GitHub PR URL>
**Validation:** lint:all · test:changed · handbook:check if needed

**Post-merge:** `Fixes FMD-NEXTJS-…` → Sentry auto-resolve
```

## If not fixable with high confidence — investigation (unresolved only)

Use only for **unresolved** (or **regressed**) issues where a PR is **not** opened. Still start with **TL;DR** (🟡 investigate / 🔴 act). Cap **~25 lines** unless `force_investigation`.

```markdown
## Sentry investigation — no PR

**TL;DR:** 🟡 <one sentence — what’s wrong and why no PR yet>

**Issue(s):** …
**Sentry:** <issue URL>

**What we know:** <3 bullets max>

**Recommended follow-up:** <1–3 bullets>

**Do not:** <one line>
```

## Sentry-only (noise / accepted ignore)

`update_issue` ignore with handbook reason — **no PR**. Run message ≤8 lines: issue id, ignore reason, handbook link.