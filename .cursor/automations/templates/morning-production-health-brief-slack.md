# Morning production health — Slack template

**Runbook:** [morning-production-health-brief.md](../morning-production-health-brief.md)  
**Locale:** [maintainer-locale.md](../maintainer-locale.md)  
**Layout:** [automation-slack-readability.md](../automation-slack-readability.md) (required at compose time)

Post **exactly one** message. Slack **mrkdwn** only. **Blank line** between every `*Section*` below. Target **≤ ~100 lines** — trim *Known noise* before compressing traffic.

```
*FilterMyDiscogs — morning brief*
_{Weekday, Month D, YYYY}_ · Production · last 24h (+ 7d context)

*TL;DR*
{🟢 calm | 🟡 watch | 🔴 act} — one plain-language sentence

*Product pulse* _(rolling 24h · `activity` from GET /api/cron/morning-brief-pulse)_
• Signups: {activity.newUsers}
• Crates created: {activity.newCrates}
• Playlists created: {activity.newPlaylists}
• Releases added to crates: {activity.newReleases}
• Active playback users: {activity.activePlaybackUsers}
• Track rows with play activity: {activity.tracksWithRecentPlay24h}
• First-time track rows: {activity.newUserTracks}
• _(omit whole section if pulse fetch failed — say so in Gaps)_

*Action today* _(max 5)_
• {P0|P1} — <https://…|FMD-NEXTJS-X> _{short title}_
  {users} users · {events} events (24h)
  _Why:_ one line
• _None_ — no P0/P1 fix today

────────────

*Overnight*
• New unresolved (24h): {n}
• User-visible open: {n}
• Feedback reports: {n}
• Deploys (prod): `` `{sha}` `` — {subject from git} — {ET}
  _(max 2 deploys; PR # only from `git log`, not `gh pr view`)_

*Errors worth watching* _(skip if empty or duplicate of Action)_
• <url|FMD-NEXTJS-X> _{title}_ — one line

────────────

*Traffic* _(24h)_
• Pageviews: {total} ({vs prior 24h, or —})
• Top routes:
  • `/collection` — {n}
  • `/` — {n}
  • _(top 5 max)_
• Top referrers:
  • {hostname} — {n}
  • *direct / none* — {n}
• Devices: mobile {n} · desktop {n} · tablet {n}
• Countries: {code n} · … _(max 5 short pairs)_
• UTM: {source n} or _none meaningful_
• Note: {spike | drop | normal | —}

*Speed* _(7d, top routes)_
• `` `{route}` `` — {metric} {value} — {good | needs attention | unknown}
• _Skipped:_ {reason} — Speed Insights in Vercel

*Known noise* _(no action; omit section if empty)_
• one documented cluster per bullet

────────────

*Links*
• <https://filtermydiscogs.sentry.io/issues/?project=fmd-nextjs&query=is%3Aunresolved+environment%3Aproduction|Sentry production backlog>
• <https://vercel.com/worldwadeweb/filtermydiscogs|Vercel project>
• Open PRs → staging, CI failing: {n} — only if `gh pr list` shows failures; else omit

_Automated morning brief — optional fix PR skipped when no P0/P1 same-day fix. Merged PR cards on the Grok Build run page are deploy/history noise, not PRs opened this run. Slack-only: `open_pr: false`. Else [Sentry automation](../sentry-incident-investigation.md) or manual `staging` PR._
```

## Morning-specific rules

- Issue ids: `FMD-NEXTJS-1K` (short id from URL)
- Links: Slack `<url|label>` form
- **Times:** [maintainer-locale.md](../maintainer-locale.md) (`ET`)
- If everything is green: TL;DR 🟢 and Action _None_ — still send the brief
- Shared layout rules: [automation-slack-readability.md](../automation-slack-readability.md)