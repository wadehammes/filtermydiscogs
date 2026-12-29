# Playwright e2e

## Six-second budget (chromium)

Unless listed below, each test should finish in **≤6 seconds** on the **chromium** project in CI-like runs (`CI=true`, `next start` on port **6767**). Shared timeouts live in [`e2eTimeouts.constants.ts`](./e2eTimeouts.constants.ts); config wires `expect` and default test timeouts in [`playwright.config.ts`](../playwright.config.ts).

**Patterns**

- Prefer landmarks and `expect`/`expect.poll` over `page.waitForTimeout`.
- Authenticated collection tests: use [`gotoReleasesWorkspace`](./helpers/releasesWorkspace.ts) (`domcontentloaded`, route-ready timeouts).
- Do not weaken assertions to shave time.

## Documented time-based exceptions

These specs call `test.describe.configure({ timeout })` with a higher ceiling because they assert behavior over elapsed time (watchdog arms, MSW delays, playback ticks, multi-surface flows). Source of truth: [`e2eTimeBasedTestExceptions.constants.ts`](./e2eTimeBasedTestExceptions.constants.ts).

| Spec                                                     | Configured timeout             | Why                                     |
| -------------------------------------------------------- | ------------------------------ | --------------------------------------- |
| `authenticated-embed-watchdog.spec.ts`                   | 90s (nested blocks up to 120s) | Production watchdog / skip timing       |
| `authenticated-cross-surface-playback.spec.ts`           | 180s                           | One chained public + authenticated flow |
| `authenticated-discogs-release-batch-resilience.spec.ts` | 120s                           | Batch enrich delays                     |
| `authenticated-manual-queue-playback.spec.ts`            | 90s                            | Queue curation + playback               |
| `authenticated-playback-queue-advance.spec.ts`           | 120s                           | Delayed enrich + queue advance          |
| `authenticated-playlist-multi-track.spec.ts`             | 90s                            | Multi-row playlist + enrich             |
| `authenticated-similar-queue-playback.spec.ts`           | 120s                           | Similar queue + watchdog                |
| `authenticated-playback-dock-controls.spec.ts`           | 30s                            | Reload + elapsed progression            |
| `authenticated-playback-transport-sync.spec.ts`          | 30s                            | Pause grace + mock retries              |
| `authenticated-playlist-playback.spec.ts`                | 30s                            | 2.5s delayed enrich race                |
| `a11y-axe-audit.spec.ts`                                 | 120s                           | Multi-route axe audits (`@full-suite`)  |

**CI vs local:** `e2eTimeouts.constants.ts` reads `CI` — on CI the default test timeout is **30s** with tighter navigation/route-ready caps; local `next dev` runs keep **120s** / **60s** navigation headroom for cold compiles.

Named wall-clock waits live in [`helpers/e2eWallClockWaits.ts`](./helpers/e2eWallClockWaits.ts) (prefer these over bare `waitForTimeout` in specs).
