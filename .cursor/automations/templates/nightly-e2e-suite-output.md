# Nightly E2E suite — output templates

Load only when composing the run summary or Slack (see [nightly-e2e-suite.md](../nightly-e2e-suite.md) **Run path**). Apply [automation-slack-readability.md](../automation-slack-readability.md) + [maintainer-locale.md](../maintainer-locale.md).

## Skipped — staging E2E full green

Use when **Run path step 0** skips local Playwright (GitHub **E2E full** already **`success`** for **`origin/staging`** HEAD). **No PRs.**

```
*FilterMyDiscogs — nightly E2E*
_{Weekday, Month D, YYYY}_ · staging `STAGING_SHA`

*TL;DR* 🟢 Skipped local suite — staging **E2E full** already green.

*Gate*
• Workflow: `E2E full` (`.github/workflows/e2e-full.yml`) — not PR E2E smoke
• Run: {url from gh run list}
• `headSha` matches current `staging`
• Local `pnpm test:e2e`: not run

*Trigger*
• `skip_if_green`: true (default) · override: `force_run` / `skip_if_green: false`
```

## All clear (green suite)

```
*FilterMyDiscogs — nightly E2E*
_{Weekday, Month D, YYYY}_ · staging `STAGING_SHA` · full matrix (chromium, phone, tablet)

*TL;DR* 🟢 Full §9 E2E green on staging.

*Suite*
• Command: {pnpm test:e2e | CI=1 playwright test after build:e2e}
• Projects: chromium, phone, tablet · 0 failed
• MSW: no unhandled `/api/*`

*Deferred / tracked*
• {none | MEMORIES — awaiting PR #NNN for e2e-full-suite-hang}
```

## Failures — fix PR(s) opened

```
*FilterMyDiscogs — nightly E2E*
_{Weekday, Month D, YYYY}_ · staging `STAGING_SHA`

*TL;DR* 🔴 {N} failing spec(s) — {P} fix PR(s) opened.

*Failures*
• CI **E2E full** run: {url} · shards: {e.g. 1/3, 2/3}
• `{spec.ts}` — {project} — {one-line symptom from log grep, not annotations alone}
• …

*Fix PRs* (stack)
• #{N} — {class: prod | flaky | drift} — {slug}
• …

*Validation*
• Local: full matrix re-run (chromium, phone, tablet) before push
• CI: {subscribed | green | fix budget exhausted — checks: …}

*Deferred*
• {failures beyond max_prs | duplicate of #NNN / e2e-full-suite-hang}
```

## Dry run (`open_pr: false` or `test_run: true`)

```
*FilterMyDiscogs — nightly E2E (dry run)*
_{Weekday, Month D, YYYY}_ · staging `STAGING_SHA`

*TL;DR* {🟢 green | 🔴 red} — no PRs (`open_pr: false`).

*Suite*
• {command + outcome summary}

*Would have opened*
• {fix list or “none”}
```

## CI in progress (intermediate)

Use **`is_final_message: false`** when at least one fix PR is still red but subscribed.

```
*FilterMyDiscogs — nightly E2E*
_{Weekday, Month D, YYYY}_

*TL;DR* 🟡 Fix PR(s) open — CI follow-up in progress.

*PRs*
• #{N} — {branch} — {latest check state}

*Next*
• Subscribed on {branch}; will fix or exhaust budget per runbook.
```