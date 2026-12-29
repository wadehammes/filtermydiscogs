# MEMORIES — in-flight fixes

**Policy:** [automation-memories.md](./automation-memories.md). **Only** rows with `open` or `rejected` PRs — no run logs.

Reconcile with `gh pr view` each run; delete merged rows and `rejected` rows older than **30 days**.

---

## deep-bug-scan

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## nightly-e2e-suite

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## sentry-incident

| Date (ET) | Key | Summary (one line: root cause) | PR | Status |
| --------- | --- | ------------------------------ | --- | ------ |

## weekly-ops

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## test-coverage

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2025-12-20 | `src/lib/playlist.server.ts` | Server spec: create/update/delete playlist + track remove/reorder paths | #1744 | merged |
| 2025-12-21 | `src/components/PlaylistDrawerFooter` | Footer spec: empty-state disable, Play last-played, rename save, delete confirm | #1758 | merged |
| 2025-12-24 | `src/hooks/useCollectionCommandPalette.hook.ts` | Hook spec: palette shortcut toggle + clearPromptHistory | #1799 | merged |
| 2025-12-25 | `src/lib/api-helpers.ts` | Spec: createErrorResponse, rate-limit 429, auth+rate-limit helpers, audit wrapper | #1805 | merged |
| 2025-12-26 | `src/atoms/filters.atoms.ts` | Integration: AddExcludedStyle filters list; ApplySessionFilters excluded styles + palette disabled pref hook spec | #1813 | merged |
| 2025-12-27 | `src/hooks/useReleasePlaybackDockControls.hook.ts` | Hook spec: reset-key fallbacks, seek clamp, volume + unmute-from-zero dock transport | #1819 | merged |

## handbook-fallow

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## pr-stack-hygiene

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## contact-form-triage

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## agent

Interactive sessions: same keys as other sections when applicable (`FMD-NEXTJS-*`, routes, GHSA).

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2026-12-28 | e2e-full-suite-hang | Confirmed PLAYING infoDelivery re-synced the mock embed and livelocked full e2e; cloud runs also used 2 workers | [#1837](https://github.com/wadehammes/filtermydiscogs/pull/1837) | open |
| 2026-12-29 | stacked-pr-ci | Mid-stack PR `#1852` skipped Unit gates/E2E smoke: `opened` ran before stack membership, so `branches: [staging]` matched the parent branch | [#1856](https://github.com/wadehammes/filtermydiscogs/pull/1856) | open |