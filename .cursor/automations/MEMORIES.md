# MEMORIES — in-flight fixes

**Policy:** [automation-memories.md](./automation-memories.md). **Only** rows with `open` or `rejected` PRs — no run logs.

Reconcile with `gh pr view` each run; delete merged rows and `rejected` rows older than **30 days**.

---

## deep-bug-scan

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## sentry-incident

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## weekly-ops

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## test-coverage

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2025-12-19 | `src/hooks/useFilterViews.hook.ts` | Hook spec: save/apply/delete filter views + duplicate guards | #1726 | open |

## handbook-fallow

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## pr-stack-hygiene

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## agent

Interactive sessions: same keys as other sections when applicable (`FMD-NEXTJS-*`, routes, GHSA).

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2026-12-19 | playback-watchdog-sentry | `reportPlaybackSkipToSentry` dropped all watchdog skips before the not_embeddable probe | https://github.com/wadehammes/filtermydiscogs/pull/1727 | open |
| 2026-12-19 | playback-iframe-load-harden | `PersistentYoutubeIframe` ignored the real load event after the 250ms fallback | https://github.com/wadehammes/filtermydiscogs/pull/1728 | open |
