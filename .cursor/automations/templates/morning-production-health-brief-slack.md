# Morning production health — Slack template

**Runbook:** [morning-production-health-brief.md](../morning-production-health-brief.md)  
**Locale:** [maintainer-locale.md](../maintainer-locale.md)

Post **exactly one** message. Use Slack **mrkdwn** (not GitHub-flavored tables). Keep total length **under ~120 lines**; prefer bullets over tables.

```
*FilterMyDiscogs — morning brief*
_{Weekday, Month D, YYYY}_ · Production · last 24h (+ 7d context)

*TL;DR*
{One sentence overall: 🟢 calm | 🟡 watch | 🔴 act — plain language, no jargon stack}

*Action today* _(max 5 bullets)_
• {Priority} — <FMD-NEXTJS-X> _{short title}_ — {users/events 24h} — <https://filtermydiscogs.sentry.io/issues/…|Sentry>
  _Why:_ one line
• …
• _None_ — production stable; no P0/P1

*Overnight*
• New unresolved (24h): {n}
• User-visible open: {n} ({delta phrase if known})
• Feedback reports: {n}
• Deploys (production): {short sha} ({title}) {ET} — max 2; PR # only if already in `git log` subject — no `gh pr view` on merged PRs

*Errors worth watching* _(only if not in Action)_
• …

*Traffic* _(24h)_
• Pageviews: {total} ({vs prior 24h phrase, or “—”})
• Routes: `/collection` {n}, `/` {n}, …
• Referrers: {hostname n}, {…} — *direct / none* {n} when present
• Countries: {code n}, … _(top 5)_
• Devices: {mobile|desktop|tablet} {share or counts}
• Campaigns: {utmSource n, …} or _none meaningful_
• Note: {spike/drop/normal one line, or “—”}

*Speed* _(7d, top routes)_
• {route}: {metric} {value} — {good|needs attention|unknown}
• …
• _Skipped:_ {auth/plan reason} — check Speed Insights in Vercel

*Known noise* _(no action)_
• …

*Links*
• <https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs&query=is%3Aunresolved+environment%3Aproduction|Sentry production backlog>
• <https://vercel.com/worldwadeweb/filtermydiscogs|Vercel project>
• Open PRs to staging: {n} failing CI — only if `gh pr list` works and failures exist; else omit

_Automated morning brief — optional fix PR skipped when no P0/P1 same-day fix. **Merged** PRs on the Grok Build run page are from deploy/history lookups, not PRs opened this run. Slack-only: trigger **`open_pr: false`**. Otherwise [Sentry automation](../sentry-incident-investigation.md) or manual `staging` PR._
```

## Formatting rules

- Issue ids: `FMD-NEXTJS-1K` (short id from URL)
- Links: Slack `<url|label>` form
- **Times:** [maintainer-locale.md](../maintainer-locale.md) (`ET`, `America/New_York`)
- No large markdown tables in Slack
- No secrets, no stack traces in Slack (link to Sentry instead)
- If everything is green: TL;DR 🟢 and Action “None” — still send the brief (confirms the job ran)