# Post-merge staging smoke advisor (Cursor Automation → Slack)

## Maintainer — Cursor UI (set once)

**Source of truth:** this file on branch **`staging`**. Change policy in git only — **do not** update the Cursor **Instructions** field when this file changes.

**Instructions** (paste once when creating the automation):

```markdown
Before any substantive work: read the entire file `.cursor/automations/post-merge-staging-smoke.md` in the cloned repository and follow it exactly. Obey repo workspace rules. Configured actions (Slack, open PR, etc.) set delivery channel only.
```

| Edit in git | Edit in Cursor UI |
| ----------- | ----------------- |
| This runbook + linked files under `.cursor/automations/` | Repo, branch **`staging`**, schedule, tools/actions — not the paragraph above |

Cron runs should **`git fetch origin staging`**.

---

## Before you start

Follow [automation-session-start.md](./automation-session-start.md) (checkout **`staging`**, load order), then **Run path** below.

---

## Run path (token-efficient)

1. **Trigger / risky merge list** — `git log` window only (not full history).
2. Vercel/Sentry **scoped** queries from **Process** — no broad production triage (morning brief owns that).
3. **Slack message format** — last.

---

**Read-only** advisor after **risky merges** to **`staging`**: preview/production-adjacent errors, deploy status, manual smoke reminder. Does **not** run **`pnpm test:e2e`** in cloud unless the environment explicitly supports it—default is **recommend** `mise run ci-smoke` locally.

**Dates/times:** [maintainer-locale.md](./maintainer-locale.md)

## Goal

Catch “green CI, unhappy deploy” within **24–48h** of merges touching auth, Prisma, playback, or Collection Ask.

## High-risk path heuristics

Flag merges to **`staging`** merged in the last **48h** whose files match **any**:

| Area        | Path patterns (grep merged PR files)                                      |
| ----------- | --------------------------------------------------------------------------- |
| Prisma / DB | `prisma/`, `src/prisma/`, `**/migrations/**`                                |
| OAuth / API | `src/app/api/`, `src/lib/discogs`, session/cookie auth libs                |
| Playback    | `src/hooks/useReleasePlayback`, `src/utils/releasePlayback`, playback docs |
| Collection Ask | `collectionCommand`, `collection/command`, `interpret-prompt`          |

Use **`gh pr list --base staging --state merged --limit 20`** + **`gh pr view <n> --json mergedAt,files`** (or `gh api` compare) to find candidates.

If **no** high-risk merges in window: post a **short** Slack all-clear (one line) or skip per schedule config **`skip_if_quiet: true`** in trigger.

## Workflow

```
1. git fetch origin staging
2. Identify high-risk merged PRs (48h window)
3. Vercel: latest staging/preview deployment for project filtermydiscogs — state READY?
4. Vercel get_runtime_errors since 24h (production if staging was promoted; else preview if available)
5. Sentry: firstSeen:-48h environment:production — only issues with src/ or new regressions
6. Slack summary + manual next steps (ci-smoke, spot-check routes)
```

## Suggested manual smoke (link in Slack)

When any high-risk merge listed:

- `mise run ci-smoke` or `pnpm test:e2e` per [platform.md](../../docs/handbook/platform.md) Playwright section
- Spot-check: `/collection`, release playback, login/oauth if auth touched

## Do not

- Open PRs from this automation
- Merge or deploy
- Claim e2e passed unless the run actually executed in the automation log

## Slack message format

```
*FilterMyDiscogs — staging smoke advisor*
_{Weekday, Month D, YYYY}_ · merges last 48h

*High-risk merges*
• <PR #|title> — merged {ET} — {area tags}
• _None_ — quiet window

*Deploy / errors*
• Latest staging/preview: {state} — {url or id}
• Runtime errors (24h): {none | one-line cluster}
• Sentry new prod (48h): {n} — {ids worth watching or “none with src/”}

*Recommended*
• {run ci-smoke | spot-check /collection | none}

_Automated advisor — not a substitute for e2e. Fixes: staging PR or Sentry automation._
```

## Maintainer setup

| Item     | Action                                                          |
| -------- | --------------------------------------------------------------- |
| Schedule | Daily off-peak ET (e.g. 8:30 PM) or **manual** after big merge |
| MCP      | Vercel + Sentry OAuth                                           |
| `gh`     | Merged PR metadata                                              |

## Trigger context

- **Scheduled:** daily quiet check
- **Manual:** `pr:1234` or “after Prisma merge” in trigger body — always post full template