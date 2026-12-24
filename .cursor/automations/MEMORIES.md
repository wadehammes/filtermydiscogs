# MEMORIES — in-flight fixes

**Policy:** [automation-memories.md](./automation-memories.md). **Only** rows with `open` or `rejected` PRs — no run logs.

Reconcile with `gh pr view` each run; delete merged rows and `rejected` rows older than **30 days**.

---

## deep-bug-scan

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2026-12-24 | `collection-grid-page-clamp-during-load` | `useCollectionGridPagination` clamped `?page=` against the in-memory list while Discogs pages were still streaming, rewriting later pages to page 1 | #1800 | open |
| 2026-12-24 | `phone-fab-dock-next-overlap` | Collection crate FAB sat on the phone playback dock and intercepted **Next track** taps | #1801 | open |

## sentry-incident

| Date (ET) | Key | Summary (one line: root cause) | PR | Status |
| --------- | --- | ------------------------------ | --- | ------ |
| 2026-12-23 | FMD-NEXTJS-M | Mobile coarse-pointer fast-network 5s arms + buffering zeroing infoDelivery prevented confirm | #1797 | open |
| 2025-12-19 | FMD-NEXTJS-20 | `sendResendEmail` — Resend HTTP/2 headers timeout on contact form; cap fetch + retry | #1741 | open |

## weekly-ops

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |

## test-coverage

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2025-12-20 | `src/lib/playlist.server.ts` | Server spec: create/update/delete playlist + track remove/reorder paths | #1744 | merged |
| 2025-12-21 | `src/components/PlaylistDrawerFooter` | Footer spec: empty-state disable, Play last-played, rename save, delete confirm | #1758 | merged |
| 2025-12-22 | `src/components/PlaylistDrawerTracks` | Tracks spec: loading, not-found, row play last-played, remove track API | #1780 | open |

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