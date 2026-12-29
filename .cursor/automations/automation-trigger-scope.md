# Automation trigger scope (token-efficient)

**Applies to:** scheduled and manual Cursor automations. Paste a **JSON body** (or key/value fields your scheduler supports) into the trigger payload so the agent does not re-discover scope every run.

**Cross-run policy:** [automation-session-start.md](./automation-session-start.md). **MEMORIES:** [MEMORIES.md](./MEMORIES.md) + [automation-memories.md](./automation-memories.md). **PR dedup:** [automation-pr-dedup.md](./automation-pr-dedup.md) when `open_pr` is true.

## Payload shape

Use a single JSON object. Unknown keys are ignored; prefer explicit booleans over omission.

```json
{
  "runbook": "morning-production-health-brief",
  "open_pr": true,
  "max_prs": 1,
  "test_run": false,
  "sentry_issue_url": "",
  "theme": "",
  "hours_lookback": 24
}
```

| Field | Type | When to set |
| ----- | ---- | ----------- |
| `runbook` | string | Optional slug matching `.cursor/automations/<slug>.md` when one scheduler drives multiple bots — agent reads **only** that runbook after session-start. |
| `open_pr` | boolean | **`false`** for Slack-only, digests, and manual smoke tests. **`true`** only when this run may create a PR (respect per-runbook caps). |
| `max_prs` | number | Cap PRs this run (`test-coverage` default **6**; most bots **1**). Use **`0`** to forbid PRs even if `open_pr` is true. When **> 1**, layers must **stack** in one chain per [automation-pr-dedup.md](./automation-pr-dedup.md#multi-pr-runs-stack-in-one-chain) — not sibling PRs off **`staging`**. |
| `test_run` | boolean | **`true`** → prefix titles with `_[test]_`, skip production mutations, prefer `open_pr: false`. |
| `sentry_issue_url` | string | [sentry-incident-investigation.md](./sentry-incident-investigation.md) — skip backlog search; start with `get_sentry_resource` on this URL. |
| `sentry_issue_id` | string | Short id e.g. `FMD-NEXTJS-1K` when URL omitted. |
| `force_investigation` | boolean | Sentry automation: use full **investigation** template even when issue is resolved (default **false** → short acknowledgment on manual resolve). |
| `theme` | string | [test-coverage.md](./test-coverage.md) — optional area hint: `playback`, `collection-command`, `api/collection`, etc. |
| `hours_lookback` | number | Post-merge smoke / brief / [deep-bug-scan](./deep-bug-scan.md) commit window (default per runbook). |
| `pr_number` | number | [pr-stack-hygiene.md](./pr-stack-hygiene.md) — focus one failing PR instead of full rollup. |
| `slack_channel_id` | string | [contact-form-slack-triage.md](./contact-form-slack-triage.md) — channel from Slack trigger when injected. |
| `slack_message_ts` | string | [contact-form-slack-triage.md](./contact-form-slack-triage.md) — parent message to triage. |
| `skip_if_green` | boolean | [nightly-e2e-suite.md](./nightly-e2e-suite.md) — default **`true`**: skip local Playwright when latest completed **E2E full** on **`staging`** succeeded for current HEAD. **`false`** forces a local run. |
| `force_run` | boolean | [nightly-e2e-suite.md](./nightly-e2e-suite.md) — **`true`** → same as **`skip_if_green: false`**; always run local §9. |

## Per-runbook defaults

| Runbook | Slack | Default `open_pr` | Default `max_prs` | Pin in trigger when… |
| ------- | ----- | ----------------- | ----------------- | -------------------- |
| morning-production-health-brief | yes | `true` | `1` | Manual test → `open_pr: false` |
| sentry-incident-investigation | run summary | `true` | `1` | Pass `sentry_issue_url` from alert; **`open_pr: false`** on resolve/ignore webhooks |
| weekly-ops-health | yes | `true` | `3` | scheduled runs should pin **`3`** |
| test-coverage | run summary | `true` | `6` | `max_prs: 1` for single-theme runs; scheduled runs should pin **`6`** |
| handbook-fallow-drift | yes | `true` | `1` | — |
| pr-stack-hygiene | summary | `true` | `1` | `pr_number` for one PR |
| sentry-feedback-digest | yes | `false` | `0` | Always |
| release-readiness-brief | yes | `false` | `0` | Always |
| post-merge-staging-smoke | yes | `false` | `0` | `hours_lookback` after big merge |
| deep-bug-scan | yes | `true` | `1` | **`max_prs` ≤ 3** (hard cap in runbook); risky window → `3`; `hours_lookback`; trial → `open_pr: false` |
| nightly-e2e-suite | yes | `true` | `3` | Scheduled nightly → pin **`3`**; default **`skip_if_green: true`**; dry run → `open_pr: false`, `test_run: true`; force local suite → `force_run: true` |
| contact-form-slack-triage | thread | `true` | `1` | Slack event on **#contact-form**; dry run → `open_pr: false`, `test_run: true` |

**Deep bug scan (scheduled — typical):**

```json
{
  "open_pr": true,
  "max_prs": 1,
  "hours_lookback": 48
}
```

**Deep bug scan (risky merge window — at most 3 stacked fix PRs; further bugs → GitHub issues):**

```json
{
  "open_pr": true,
  "max_prs": 3,
  "hours_lookback": 48
}
```

**Test coverage (scheduled):**

```json
{
  "open_pr": true,
  "max_prs": 6
}
```

**Weekly ops (scheduled):**

```json
{
  "open_pr": true,
  "max_prs": 3
}
```

**Nightly E2E suite (scheduled — typical):**

```json
{
  "open_pr": true,
  "max_prs": 3
}
```

**Nightly E2E suite (dry run — suite only, no fix PRs):**

```json
{
  "open_pr": false,
  "test_run": true
}
```

**Nightly E2E suite (force local §9 despite green staging E2E full):**

```json
{
  "open_pr": true,
  "max_prs": 3,
  "force_run": true
}
```

## Bootstrap hint (Cursor Instructions)

Add one line when your scheduler supports JSON injection:

```markdown
Trigger JSON (if provided): obey `open_pr`, `max_prs`, `sentry_issue_url`, and `theme` from the run payload before discovery. See `.cursor/automations/automation-trigger-scope.md`.
```

## Run summary (when deferring via payload)

When `open_pr: false` or dedup defers work, still post Slack/run summary with: **Trigger:** `open_pr`, `max_prs`, pinned issue/theme — **Outcome:** deferred reason.