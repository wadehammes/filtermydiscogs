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
| 2026-12-31 | FMD-NEXTJS-27 | Resend API key domain not verified on welcome email during OAuth callback; login OK, Sentry 500 noise | #1887 | open |
| 2026-12-31 | FMD-NEXTJS-20 | Contact form side-effect Slack webhook used unbounded fetch; masked by Resend timeout fix #1741 | #1888 | open |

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
| 2026-12-29 | `src/lib/admin-stats.server.ts` | Server spec: engagement windows/funnel averages + account contact overview mapping | #1853 | merged |
| 2026-01-01 | `src/lib/admin-user-lookup.server.ts` | Server spec: full lookup mapping, analytics consent labels, contact trim, playback defaults | #1890 | merged |
| 2026-01-02 | `src/lib/admin-helpers.ts` | Spec: verifyAdminUser identity gate, cookie/request entry, invalid ADMIN_USER_ID and OAuth errors | #1891 | merged |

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
| 2026-12-28 | playback/cross-release-autoplay | Dock remounted `PersistentYoutubeIframe` on `release.instance_id`, so smartphone release switches needed a second YouTube start | https://github.com/wadehammes/filtermydiscogs/pull/1836 | open |
| 2026-12-28 | playback/public-playlist-second-row | Persistent iframe `loadAndPlay` used `loadVideoById`, which left the next public playlist upload at duration 0 so later row clicks showed no elapsed time; dock progress throttle also dropped the cued upload duration after YouTube went quiet | https://github.com/wadehammes/filtermydiscogs/pull/1836 | open |
| 2026-12-30 | code-scanning/js-clear-text-cookie-18-19 | `useCollectionData.hook.spec.ts` assigned `document.cookie` for `discogs_username` without `Secure`; stub via `setDocumentCookieForTests` | https://github.com/wadehammes/filtermydiscogs/pull/1873 | open |
| 2026-12-30 | GHSA-w4g8-mp59-hhc3 | Transitive `glob@15.0.12` (Jest / Sentry / Prisma nft) matched Dependabot follow-up; override `glob@>=15.0.20` | https://github.com/wadehammes/filtermydiscogs/pull/1874 | open |
