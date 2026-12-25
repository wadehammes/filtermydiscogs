# MEMORIES — in-flight fixes

**Policy:** [automation-memories.md](./automation-memories.md). **Only** rows with `open` or `rejected` PRs — no run logs.

Reconcile with `gh pr view` each run; delete merged rows and `rejected` rows older than **30 days**.

---

## deep-bug-scan

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2026-12-25 | `playlist-unplayable-row-skip-forward` | `playPlaylistTrack` claimed intent on the clicked unplayable key, then `planPlaylistPlaybackStart` skip-forwarded, so start was treated as superseded | #1804 | open |

## sentry-incident

| Date (ET) | Key | Summary (one line: root cause) | PR | Status |
| --------- | --- | ------------------------------ | --- | ------ |
| 2026-12-23 | FMD-NEXTJS-M | Mobile coarse-pointer fast-network 5s arms + buffering zeroing infoDelivery prevented confirm | #1797 | open |
| 2026-12-24 | FMD-NEXTJS-23 | OAuth request_token 429 surfaced as generic 500 in Sentry | #1803 | open |
| 2025-12-19 | FMD-NEXTJS-20 | `sendResendEmail` — Resend HTTP/2 headers timeout on contact form; cap fetch + retry | #1741 | open |

## weekly-ops

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## test-coverage

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2025-12-20 | `src/lib/playlist.server.ts` | Server spec: create/update/delete playlist + track remove/reorder paths | #1744 | merged |
| 2025-12-21 | `src/components/PlaylistDrawerFooter` | Footer spec: empty-state disable, Play last-played, rename save, delete confirm | #1758 | merged |
| 2025-12-24 | `src/hooks/useCollectionCommandPalette.hook.ts` | Hook spec: palette shortcut toggle + clearPromptHistory | #1799 | merged |
| 2025-12-25 | `src/lib/api-helpers.ts` | Spec: createErrorResponse, rate-limit 429, auth+rate-limit helpers, audit wrapper | #1805 | open |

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