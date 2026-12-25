# Sentry user feedback digest (Cursor Automation → Slack)

## Maintainer — Cursor automation prompt (single source of truth)

Do **not** paste this file into Cursor **Instructions**. Keep the UI prompt short; this markdown in git is authoritative.

**Cursor Instructions (copy only this into the automation):**

```markdown
You are the filtermydiscogs Sentry user feedback digest automation (Slack-only — no PRs).

Token-efficient session load:
1. Read `.cursor/automations/automation-session-start.md` once.
2. Read only `.cursor/automations/sentry-feedback-digest.md` — follow **Run path**.

Do not load other automations, full `AGENTS.md`, or whole handbook chapters. Obey repo workspace rules.
```

| Edit policy here | Edit Cursor UI |
| ---------------- | -------------- |
| Full runbook, gates, templates | Bootstrap paragraph above only |

---

## Run path (token-efficient)

1. **Scope** + Sentry query (feedback tags only) — one `search_issues` pass.
2. **Process** / triage bullets — platform.md Collection Ask section if tags match (Grep handbook for heading; do not load full discogs.md).
3. **Slack message format** — last ([maintainer-locale.md](./maintainer-locale.md) for times).
4. **End of work** — [automation-session-start.md → End of work](./automation-session-start.md#end-of-work-mandatory): run **`/pre-merge-review`** and **`/handbook-review`** before finishing.

---

Weekly **product triage** for Sentry **User Feedback** — Collection Ask, playback skip, menu reports. **Read-only:** no PRs, no `update_issue`, no prod data edits.

**Repo:** `wadehammes/filtermydiscogs`  
**Sentry:** org `filtermydiscogs` / project `fmd-nextjs`  
**Dates/times:** [maintainer-locale.md](./maintainer-locale.md)

## Goal

Surface what users reported in-app without mixing feedback into P0/P1 error automation. Give one place to decide prompt/UX follow-ups.

## Handbook

- [platform.md → Sentry runbook](../../docs/handbook/platform.md#sentry-runbook) — Collection Ask feedback triage
- [collection-command-palette.md](../../docs/handbook/feature-guides/collection-command-palette.md) — feedback tags and flows

## Sentry queries

Run each; dedupe by issue id.

```
issue.category:feedback environment:production
issue.category:feedback tags[feedback_source:collection_command]
issue.category:feedback tags[feedback_source:playback_skip_report]
```

For the top issues by `times_seen` or `last_seen`: **`get_issue_details`** — title, tags (`feedback_source`, filter intent if present), **24h/7d** event count, one example user message (truncate; no PII beyond what Sentry already stores).

## Workflow

```
1. search_issues (queries above, period 30d)
2. Group by feedback_source tag (or “untagged”)
3. Rank: open unresolved first, then by last_seen
4. Post Slack (template) — always send (even “0 new” confirms the job)
```

## Do not

- Open fix PRs from this automation (use interactive agent or [sentry-incident-investigation.md](./sentry-incident-investigation.md) only when feedback reveals a **code defect** with `src/` stack — rare)
- Resolve/ignore issues without maintainer direction
- Paste full user emails or free-text rants into Slack — use issue title + link

## Slack message format

Follow [automation-slack-readability.md](./automation-slack-readability.md) at compose time.

```
*FilterMyDiscogs — feedback digest*
_{Weekday, Month D, YYYY}_ · last 30d (+ 7d activity)

*TL;DR*
{count} open feedback issue(s); {one-line theme or “quiet week”}

*By source*
• *Collection Ask* — {n} — e.g. <url|FMD-NEXTJS-X> _{short title}_ — last {ET time}
• *Playback skip* — …
• *Other / untagged* — …

*Suggested product follow-up* _(max 3 bullets)_
• …
• _None_ — no new themes

*Links*
• <https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs&query=issue.category%3Afeedback|All feedback>

_Product triage only — not on-call. Error fixes: morning brief / Sentry automation._
```

## Maintainer setup

| Item     | Action                                                                 |
| -------- | ---------------------------------------------------------------------- |
| Schedule | Weekly — e.g. Monday 8:00 AM ET ([maintainer-locale.md](./maintainer-locale.md)) |
| MCP      | Sentry plugin OAuth                                                    |
| Slack    | Automation delivery                                                    |

## Trigger context

- **Scheduled:** Slack only
- **Manual:** optional `feedback_source:` filter in trigger body