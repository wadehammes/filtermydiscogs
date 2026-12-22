# Automation Slack readability (all digests)

Single source of truth for **how** scheduled automations format Slack messages. **What** to include stays in each runbook and [templates/](./templates/). **When** to load this file: compose time only ([automation-session-start.md](./automation-session-start.md) → Deliverables).

**Locale (dates/times):** [maintainer-locale.md](./maintainer-locale.md) — always **`ET`**, `America/New_York`.

## Goals

1. **Skim in under two minutes on phone** — verdict and actions without horizontal scrolling or awkward wraps.
2. **Clear rhythm** — same section order and visual breaks across bots.
3. **One idea per line** — especially metrics, routes, and issue rows.
4. **Detail behind links** — stacks and JSON stay in Sentry, Vercel, GitHub, or the PR; not in Slack.

## Message skeleton (every Slack digest)

Use this order. Omit empty sections (do not post “N/A” headers). Put a **blank line** between every major block below.

```
*FilterMyDiscogs — {digest name}*
_{Weekday, Month D, YYYY}_ · {scope} · {window phrase}

*TL;DR*
{🟢 | 🟡 | 🔴} — one plain-language sentence (no issue-id soup)

{optional fold — runbook-specific; see “Above the fold”}

*Section name* _(short qualifier)_
• one fact
• one fact

*Links*
• <url|short label>
• …

_{one-line automated footer — italics}_
```

### Section divider (visual break)

Between major sections, use **two newlines** (blank line). Optionally add a single divider line on its own (no bullets):

```
────────────
```

Do not chain more than **three** dense bullets without a blank line or a subheading.

## Above the fold (first screen on mobile)

Immediately after **TL;DR**, show what the maintainer needs before scrolling:

| Digest | Fold content (after TL;DR) |
| ------ | -------------------------- |
| Morning production health | **Product pulse** (24h) then **Action today** (or _None_) |
| Weekly ops | **Action** (PR links or _None_) |
| Sentry feedback | **By source** — top 1–3 issues only |
| Release readiness | **Verdict** is the TL;DR line — then **Gates** (3–4 bullets max) |
| Post-merge smoke | **High-risk merges** or _None_ + **Recommended** (one line) |
| Handbook / Fallow | **TL;DR** includes snapshot verdict — then **Machine gates** |
| PR stack hygiene | CI FAIL list + Fix PR or none (keep ≤6 lines total) |

**Product pulse** (morning brief): `bash scripts/fetch-morning-brief-pulse.sh` (needs **`CRON_SECRET`** on the automation — same value as Vercel production). Map JSON `activity` to Slack — **one metric per bullet**. If secret missing, **403**, or fetch fails, omit the section and note one line under *Gaps* (do not invent numbers).

## Mobile and line length

Slack mrkdwn wraps; long lines break mid-phrase on phones.

| Do | Avoid |
| -- | ----- |
| **≤ ~72 characters** per bullet when possible | Single bullets with 5+ comma-separated facts |
| **One metric per bullet** | `Routes: /a 12, /b 9, /c 8, …` on one line |
| **Sub-bullets** (indent with two spaces before `•` if needed) for breakdowns | Packing traffic + referrers + devices into one paragraph |
| Short labels: `PV` only if the section title already says pageviews | Repeating “last 24 hours” in every bullet |
| Top **3–5** items per list; “+N more” + dashboard link | Exhaustive rankings in Slack |

### Traffic and analytics (morning brief pattern)

Split dimensions — do not merge:

```
*Traffic* _(24h)_
• Pageviews: {total} ({vs prior phrase})
• Top routes:
  • `/collection` — {n}
  • `/` — {n}
  • … _(max 5)_
• Top referrers:
  • {host} — {n}
  • *direct / none* — {n}
• Countries: {US n} · {GB n} · … _(max 5, space-separated on one line only if each pair is short)_
• Devices: mobile {n} · desktop {n}
• UTM: {source n} or _none meaningful_
• Note: {one line on spike/drop or —}
```

If a dimension has no signal, one bullet: `• Referrers: —` or omit the subsection.

### Sentry issues in Slack

One issue = up to **two** lines:

```
• P1 — <url|FMD-NEXTJS-1T> _Short title_
  {users} users · {events} events (24h) — _Why today:_ one line
```

Cap **Action** lists per runbook (morning: 5). Roll up: `• +{n} more — <dashboard url|open in Sentry>`.

## Typography (Slack mrkdwn)

| Element | Form |
| ------- | ---- |
| Title | `*FilterMyDiscogs — …*` |
| Subtitle / date | `_{date}_ · …` |
| Section headers | `*Section*` with optional `_(qualifier)_` |
| Emphasis | `*bold*` for labels; `_italic_` for secondary (“Why”, footnotes) |
| Issue ids | `FMD-NEXTJS-1K` in plain or link text |
| Routes / SHAs | backticks when short: `` `5ee763ef` ``, `` `/collection` `` |
| Links | `<https://…|Label>` — never bare multi-line URLs |
| PR refs | `#1636` in prose only when from `git log`; no `gh pr view` for merged PRs on morning brief |

**Do not** use GitHub-flavored markdown tables, `###` headings, or code fences around the whole message (Slack may show them literally).

## Length caps

| Digest type | Target |
| ----------- | ------ |
| Daily prod / feedback / smoke | **≤ ~80 lines** total |
| Morning production health | **≤ ~100 lines** (traffic split adds lines — trim *Known noise* first) |
| Weekly ops / handbook | **≤ ~80 lines** |
| PR stack hygiene | **≤ ~15 lines** |

Prefer dropping low-signal sections over shrinking font-by-density.

## Safety (all automations)

- No secrets, tokens, emails, or full user free-text in Slack
- No stack traces — link to Sentry
- No raw MCP JSON or query dumps

## Runbook → template map

| Compose from | Readability |
| ------------ | ----------- |
| [templates/morning-production-health-brief-slack.md](./templates/morning-production-health-brief-slack.md) | This file + [maintainer-locale.md](./maintainer-locale.md) |
| Inline **Slack message format** in each `*.md` runbook | This file + locale |
| [templates/test-coverage-output.md](./templates/test-coverage-output.md) | Run summaries / PR bodies — use Slack rules when pasting to Slack |
| [templates/sentry-incident-output.md](./templates/sentry-incident-output.md) | GitHub / run UI — not Slack |

## Checklist before post

- [ ] Blank line between `*TL;DR*`, fold, and each `*Section*`
- [ ] TL;DR is one sentence; emoji matches runbook severity table
- [ ] No bullet longer than ~2 wrapped lines on a narrow phone
- [ ] Lists capped; dashboard links for the rest
- [ ] Times in **ET**; title date is `America/New_York`
- [ ] Footer italic line states automation name and PR policy if applicable