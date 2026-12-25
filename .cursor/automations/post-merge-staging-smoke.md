# Post-merge staging smoke advisor (Cursor Automation → Slack)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs post-merge staging smoke advisor (Slack-only — no PRs).

Token-efficient session load:
1. Read `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/post-merge-staging-smoke.md` — follow **Run path**.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

Cron runs should **`git fetch origin staging`**.

---

## Run path (token-efficient)

1. **Trigger / risky merge list** — `git log` window only (not full history).
2. Vercel/Sentry **scoped** queries from **Process** — no broad production triage (morning brief owns that).
3. **Slack message format** — last.
4. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** before finishing.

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

Follow [automation-slack-readability.md](./automation-slack-readability.md) at compose time.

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