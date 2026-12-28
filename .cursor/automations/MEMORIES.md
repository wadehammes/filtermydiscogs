# MEMORIES — in-flight fixes

**Policy:** [automation-memories.md](./automation-memories.md). **Only** rows with `open` or `rejected` PRs — no run logs.

Reconcile with `gh pr view` each run; delete merged rows and `rejected` rows older than **30 days**.

---

## deep-bug-scan

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2026-12-28 | `collection-401-auth-recheck-retry` | `syncAuthQueryCache` used raw `checkAuth`, so a collection/crate 401 recheck skipped the username-cookie retry and could bounce a signed-in user home | https://github.com/wadehammes/filtermydiscogs/pull/1829 | open |

## sentry-incident

| Date (ET) | Key | Summary (one line: root cause) | PR | Status |
| --------- | --- | ------------------------------ | --- | ------ |

## weekly-ops

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2025-12-27 | `GHSA-wp8c-jm64-5g84` | `pnpm-workspace.yaml` override pins transitive `parse5` (Jest/jsdom) ≥8.1.1 | #1826 | open |
| 2025-12-27 | `GHSA-42h4-gpjh-8xhf` | `pnpm-workspace.yaml` override pins transitive `domutils` (svgr/email) ≥4.1.0 | #1827 | open |

## test-coverage

| Date (ET) | Key | Summary (one line: location + root cause) | PR | Status |
| --------- | --- | ----------------------------------------- | --- | ------ |
| 2025-12-20 | `src/lib/playlist.server.ts` | Server spec: create/update/delete playlist + track remove/reorder paths | #1744 | merged |
| 2025-12-21 | `src/components/PlaylistDrawerFooter` | Footer spec: empty-state disable, Play last-played, rename save, delete confirm | #1758 | merged |
| 2025-12-24 | `src/hooks/useCollectionCommandPalette.hook.ts` | Hook spec: palette shortcut toggle + clearPromptHistory | #1799 | merged |
| 2025-12-25 | `src/lib/api-helpers.ts` | Spec: createErrorResponse, rate-limit 429, auth+rate-limit helpers, audit wrapper | #1805 | merged |
| 2025-12-26 | `src/atoms/filters.atoms.ts` | Integration: AddExcludedStyle filters list; ApplySessionFilters excluded styles + palette disabled pref hook spec | #1813 | merged |
| 2025-12-27 | `src/hooks/useReleasePlaybackDockControls.hook.ts` | Hook spec: reset-key fallbacks, seek clamp, volume + unmute-from-zero dock transport | #1819 | merged |
| 2025-12-28 | `src/hooks/useDraggablePanel.hook.ts` | Hook spec: drag-pending cancel + resize persist to sessionStorage | #1828 | open |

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
| 2026-12-27 | api/auth/check | Deploy-toast refresh kicked users to login because `/api/auth/check` cleared cookies on any 401, including requests with no `discogs_session` | https://github.com/wadehammes/filtermydiscogs/pull/1825 | open |