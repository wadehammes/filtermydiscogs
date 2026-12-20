# Deep bug scan — output templates

Load only when composing the run summary or Slack (see [deep-bug-scan.md](../deep-bug-scan.md) **Run path**). Apply [automation-slack-readability.md](../automation-slack-readability.md) + [maintainer-locale.md](../maintainer-locale.md).

## No critical bugs (default)

```
*FilterMyDiscogs — deep bug scan*
_{Weekday, Month D, YYYY}_ · staging `STAGING_SHA` · last {N}h merges

*TL;DR* 🟢 No critical bugs found in reviewed commits.

*Window*
• {N} commits on `staging` · {M} merged PRs inspected
• High-risk areas touched: {list or “none in window”}

*Deferred / tracked*
• {none | MEMORIES row still open — PR #NNN awaiting review}
```

## Multi-fix run (PRs + optional issues)

```
*FilterMyDiscogs — deep bug scan*
_{Weekday, Month D, YYYY}_ · staging `STAGING_SHA`

*TL;DR* 🔴 {N} critical bug(s) — {P} fix PR(s){, M issue(s) filed}.

*Fix PRs* (stack)
• #{N} — {one-line impact}
• …

*Filed for follow-up* (PR budget exceeded)
• #{issue} — {summary} — {why issue not PR}

*Validation*
• {per-PR test notes}
```

## Fix opened (PR)

Use for run summary when **one** PR only; PR body follows the repo PR template and [automation-pr-dedup → Open or update a PR](../automation-pr-dedup.md#open-or-update-a-pr-automations).

```
*FilterMyDiscogs — deep bug scan*
_{Weekday, Month D, YYYY}_ · fix PR #{N}

*TL;DR* 🔴 Critical bug fixed — {one-line impact}.

*Bug*
• {user-visible impact}

*Root cause*
• {location + mechanism}

*Fix*
• {minimal change summary}

*Validation*
• {tests run: pnpm test:changed | targeted path | lint:all | pnpm test:e2e}
```

## Report only (no PR — confidence or policy)

```
*FilterMyDiscogs — deep bug scan*
_{Weekday, Month D, YYYY}_

*TL;DR* 🟡 Possible critical issue — no PR (see why).

*Hypothesis*
• {concrete trigger scenario}

*Why no PR*
• {uncertain fix | overlaps #NNN | deferred per MEMORIES | wrong layer for automation}

*Suggested*
• {human next step}
```