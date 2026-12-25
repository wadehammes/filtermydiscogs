# Release readiness brief (Cursor Automation → Slack)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs release readiness brief automation (Slack-only — no PRs).

Token-efficient session load:
1. Read `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/release-readiness-brief.md` — follow **Run path**.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`** and **`git fetch --tags`**. Merge policy to **`staging`**.

---

## Run path (token-efficient)

1. **Checklist** section — `gh pr list`, `gh run list`, tag diff; bounded `--json` queries only.
2. **Slack message format** — last (maintainer-locale for times).
3. No handbook load unless a checklist item fails and needs a one-line platform.md citation.
4. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** before finishing.

---

**Read-only** checklist before **`make release`** / calendar tag from **`staging`**. Does **not** tag, push, or run **`verify-vercel-for-release.sh`** (maintainer-local gate). Suggest next tag with **`pnpm release:tag:suggest`** ([platform.md → Release tag naming](../../docs/handbook/platform.md#release-tag-naming-calendar-us-eastern)).

**Repo:** `wadehammes/filtermydiscogs`  
**Production:** Vercel `filtermydiscogs` / team `worldwadeweb`  
**Dates/times:** [maintainer-locale.md](./maintainer-locale.md)

## Goal

Answer: “Is it reasonable to cut a release this week?” in one Slack message—prod health, staging CI, dependency red flags, and staging-vs-production drift.

## Handbook

[platform.md → Releases](../../docs/handbook/platform.md#releases) — who may update **`main`**, **`make release`**, **`release-tag`** workflow, mobile hotfix reconcile, **`RELEASE_PUSH_TOKEN`** / **`VERCEL_TOKEN`**

## Workflow

```
1. git fetch origin staging && git fetch --tags
2. Latest production release: Vercel list_deployments (production) or gh release view --latest
3. Compare origin/staging to latest v* tag on main lineage:
   - git log --oneline <latest-tag>..origin/staging (cap 15 lines in Slack)
4. Sentry: is:unresolved environment:production user.visible:true (count + any P0 titles)
5. bash scripts/pr-hygiene.sh --brief (or gh pr list --base staging) — any FAIL?
6. bash scripts/ops-health-check.sh — pass? (or Dependabot count only if slow)
7. Optional: morning-brief-style speed note only if CWV regressed — skip deep dive
8. Post Slack verdict: 🟢 go | 🟡 caution | 🔴 wait
```

## Verdict rules

| Verdict | When                                                                                    |
| ------- | --------------------------------------------------------------------------------------- |
| 🔴 wait | Any open prod P0 user-visible; failing PRs to `staging`; ops-health hard fail           |
| 🟡 caution | Only P2 noise; large diff since last tag (call out Prisma/playback/Ask); open feedback |
| 🟢 go   | No P0/P1 user-visible; CI green on open stack; ops snapshot acceptable                   |

**Never** imply the automation ran `make release` or verified Vercel team membership.

## Slack message format

Follow [automation-slack-readability.md](./automation-slack-readability.md) at compose time.

```
*FilterMyDiscogs — release readiness*
_{Weekday, Month D, YYYY}_ · `staging` → `main`

*Verdict*
{🟢 | 🟡 | 🔴} — {one sentence}

*Since last release* (`{tag}` @ {ET date if known})
• Commits on `staging`: {n} — {top themes in 3 bullets max}
• Production deploy: {sha short} @ {ET}

*Gates*
• Prod user-visible open: {n}
• Open PRs → staging FAIL: {n or none}
• Dependabot / audit: {one line from ops-health-check}
• Not automated: `make release` / Vercel role — maintainer runs locally

*Links*
• <https://vercel.com/worldwadeweb/filtermydiscogs|Vercel>
• <https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs&query=is%3Aunresolved+environment%3Aproduction+user.visible%3Atrue|User-visible issues>

_Read-only. Cut release: `make release` (auto ET tag) or `make release tag=vYYYY.MM.DD[.N]` from `staging` per platform.md._
```

## Safety

- No git tag, no push, no PR, no Sentry resolve
- No secrets

## Maintainer setup

| Item     | Action                                                                      |
| -------- | --------------------------------------------------------------------------- |
| Schedule | Manual default; optional weekly Friday 4:00 PM ET before weekend promotes |
| MCP      | Sentry + Vercel OAuth                                                       |
| Slack    | Automation delivery                                                         |

## Trigger context

- **Manual:** before `make release` (default)
- **Scheduled:** weekly optional “pre-weekend” ping