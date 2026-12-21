# Playback embed simplification (stacked work)

Global **queue + session** logic in [`playbackSessionState.ts`](../../src/utils/playbackSessionState.ts) and queue hooks is in good shape. **Embed lifecycle** (confirm, loading UI, watchdog, hidden tab, grace, similar-queue guards) grew as ad hoc refs and effects in [`useReleasePlaybackProvider.hook.ts`](../../src/hooks/useReleasePlaybackProvider.hook.ts) and [`useReleasePlaybackYoutubeEmbed.hook.ts`](../../src/hooks/useReleasePlaybackYoutubeEmbed.hook.ts). This stack replaces that layer with a **pure embed session** module and thinner hooks.

**Contract:** [`playback-embed-invariants.md`](playback-embed-invariants.md) + provider integration specs under **`src/context/releasePlayback.context.*.spec.tsx`** (shared helpers in [`releasePlayback.context.spec.harness.tsx`](../../src/context/releasePlayback.context.spec.harness.tsx); + E2E embed specs). No behavior change until a phase explicitly wires production code and keeps the contract green.

## Stack order (bottom → top)

| Layer         | Branch (example)                                    | PR focus                                                                                                                                                                                                                                                                                                                                                     |
| ------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Trunk         | **`staging`**                                       | —                                                                                                                                                                                                                                                                                                                                                            |
| Fix in flight | **`10-17-fix_background_queue_advance_regression`** | Hidden-tab poll while transport paused ([PR #1208](https://github.com/wadehammes/filtermydiscogs/pull/1208))                                                                                                                                                                                                                                                 |
| **Phase 0**   | **`10-17-playback_embed_phase_0_invariants`**       | Invariants doc + handbook routing (no production changes)                                                                                                                                                                                                                                                                                                    |
| **Phase 1**   | **`10-17-playback_embed_phase_1_session_module`**   | Pure [`playbackEmbedSession.ts`](../../src/utils/playbackEmbedSession.ts) + [`playbackEmbedSession.spec.ts`](../../src/utils/playbackEmbedSession.spec.ts) — hidden-tab poll selectors, visible audible-sync poll policy, load/confirm reducer (not wired to hooks yet)                                                                                      |
| **Phase 2**   | **`10-17-playback_embed_phase_2_confirm_gate`**     | **`tryConfirmPlaybackEmbedFromSignal`** + confirm helpers live in [`playbackEmbedSession.ts`](../../src/utils/playbackEmbedSession.ts); embed hook + provider call the gate (legacy [`releasePlaybackEmbedConfirm.ts`](../../src/utils/releasePlaybackEmbedConfirm.ts) re-exports remaining helpers/constants — not **`tryConfirmPlaybackEmbedFromSignal`**) |
| **Phase 3**   | **`10-17-playback_embed_phase_3_thin_hooks`**       | [`applyPlaybackEmbedSessionEvent`](../../src/utils/applyPlaybackEmbedSessionEvent.ts) + [`syncPlaybackEmbedSessionRefs`](../../src/utils/syncPlaybackEmbedSessionRefs.ts) drive legacy refs; provider loading/confirm/imperative-load and embed poll effects use session selectors                                                                           |
| **Phase 4**   | **`10-17-playback_embed_phase_4_dead_paths`**       | **`resetEmbedSession`** on **`stopPlayback`**; **`embed/load/started`** on imperative load; confirm reads from session; handbook/patterns updated                                                                                                                                                                                                            |
| **Phase 5**   | **`10-17-playback_embed_phase_5_spec_split`**       | Split context spec by invariant group ([`releasePlayback.context.*.spec.tsx`](../../src/context/) + shared [`releasePlayback.context.spec.harness.tsx`](../../src/context/releasePlayback.context.spec.harness.tsx))                                                                                                                                         |

Use **`st add <branch>`** from the layer below, then **`st ss --auto --open`** after each phase. Rebase with **`st sync`** before push.

## Stack status (after phase 5)

Phases 0–5 landed the **embed session module**, unified **`tryConfirmPlaybackEmbedFromSignal`**, session-driven loading/confirm refs, spec split, and **`resetEmbedSession`** on stop. **Provider and embed hooks are not fully “thin” yet** — watchdog arming, tab-visible recovery, and skip orchestration still live in [`useReleasePlaybackProvider.hook.ts`](../../src/hooks/useReleasePlaybackProvider.hook.ts) beside session events. Treat further embed work as either **bug fixes at documented choke points** (iframe sync, shared confirm gate) or a **future stack** that moves watchdog/visibility into session transitions and deletes duplicate refs.

**Follow-up stack (example):** `10-19-playback_embed_iframe_loaded_switch` → iframe unchanged-upload + loading defers; `10-19-playback_embed_unified_confirm` → **`shouldAllowAudibleEmbedPlaybackConfirm`** shared by provider + embed hook.

## Phase goals (summary)

- **Phase 0** — Name invariants and spec search strings so refactors have a checklist ([playback-embed-invariants.md](playback-embed-invariants.md)).
- **Phase 1** — Discriminated embed session state + `reduceEmbedSession` / selectors (hidden poll, watchdog arm policy, confirm pending).
- **Phase 2** — One `tryConfirmFromSignal(...)` instead of parallel confirm utils at the iframe boundary.
- **Phase 3** — Provider owns queue/session only; embed hook posts messages → session events.
- **Phase 4** — Delete superseded utils/refs; update [patterns.md → Release playback queue](patterns.md#release-playback-queue) to describe session module as source of truth. _(Partially done: session wired; ref deletion deferred.)_
- **Phase 5** — Provider integration specs split by invariant theme (one flat **`describe`** per file). **`jest.mock`** and **`beforeEach`** stay in each spec file; shared factories and helpers live in **`releasePlayback.context.spec.harness.tsx`** (edit those files directly — no codegen).

## Agents

- Read this chapter + [playback-embed-invariants.md](playback-embed-invariants.md) before embed refactors.
- **TDD:** extend [`playbackEmbedSession.spec.ts`](../../src/utils/playbackEmbedSession.spec.ts) (Phase 1+) before changing hooks.
- Do not add new one-off confirm/watchdog refs in the provider without a matching session transition.

## Phase 6+ lean-out map (inventory)

Phases 0–5 wired [`playbackEmbedSession.ts`](../../src/utils/playbackEmbedSession.ts) and split specs, but [`useReleasePlaybackProviderImpl.hook.ts`](../../src/hooks/useReleasePlaybackProviderImpl.hook.ts) (~1.85k lines, dozens of `useRef` / forward-ref slots) still **orchestrates** watchdog, tab-visible recovery, skip handling, and confirm-at-skip beside the session reducer. [`useReleasePlaybackYoutubeEmbed.hook.ts`](../../src/hooks/useReleasePlaybackYoutubeEmbed.hook.ts) (~1.1k lines) still owns iframe message effects and duplicate confirm entry. This section is the **ref inventory + vertical slice + backlog** for shrinking that layer without behavior change.

**Rule:** Every lean-out PR must cite an [invariant row](playback-embed-invariants.md) (or `playbackEmbedSession.spec.ts` unit) and keep the matching `releasePlayback.context.*.spec.tsx` file green, plus [`authenticated-embed-watchdog.spec.ts`](../../e2e/authenticated-embed-watchdog.spec.ts) / [`authenticated-playback-queue-advance.spec.ts`](../../e2e/authenticated-playback-queue-advance.spec.ts) smoke when touchpoints change.

### Embed session fields vs mirrored refs

[`applyPlaybackEmbedSessionEvent`](../../src/utils/applyPlaybackEmbedSessionEvent.ts) reduces state then [`syncPlaybackEmbedSessionRefs`](../../src/utils/syncPlaybackEmbedSessionRefs.ts) copies **six** fields into legacy refs. Prefer reading `embedSessionRef.current` in new code; delete a mirrored ref only when nothing reads `.current` outside React render closures that cannot see the session ref.

| Session field (`PlaybackEmbedSessionState`) | Mirrored ref (provider) | Notes |
| -------------------------------------------- | ----------------------- | ----- |
| `embedConfirmed` | `embedPlaybackConfirmedRef` | **Duplicate boolean** — also stored standalone; many guards read `.current` on the ref only. Lean-out: read `selectEmbedPlaybackConfirmed(session)` everywhere, drop standalone ref. |
| `videoUiLoading` | `isPlaybackVideoUiLoading` (state) + implicit via session sync | React state still drives UI; session is source for embed policy. |
| `imperativeLoadStartedAtMs` | `playbackVideoUiLoadingEmbedLoadStartedAtMsRef` | **Misleading name** — holds imperative load timestamp, not “UI loading embed load” only. Confirm gate reads this + session `loadStartedAtMs`. |
| `videoUiLoadingCycleStartedAtMs` | `playbackVideoUiLoadingCycleStartedAtMsRef` | Used in `resolveEmbedPlaybackConfirmGateStartedAtMs`. |
| `loadingTargetVideoId` | `playbackVideoUiLoadingTargetVideoIdRef` | Pair with `playbackVideoTransitionTargetIdRef` (React state + ref) for alignment guards. |
| `loadStartedAtMs` | `playbackEmbedLoadStartedAtMsRef` | Phase 4+ gate fallback when imperative/UI cycle null ([`playbackEmbedSession.spec.ts`](../../src/utils/playbackEmbedSession.spec.ts) — *falls back to embed load started*). |
| `loadVideoId`, `loadGeneration`, `trackSwitchGraceUntilMs` | *(no dedicated mirror)* | Good — consume from session when touching load generation or grace. |

**Not in session (orchestration-only refs in provider)** — candidates to model as session extensions or a small `playbackEmbedWatchdog` module:

| Ref cluster | Purpose today | Lean-out direction |
| ----------- | ------------- | ------------------ |
| ~~`embedWatchdogVideoIdRef`~~, ~~`embedWatchdogArmedDelayMsRef`~~, ~~`embedWatchdogSyncProbeAttemptedRef`~~, ~~`embedWatchdogLoadingRearmCountRef`~~, ~~`embedInitialWatchdogGracePendingRef`~~ (**7a** ✓) | Arm / rearm / sync-probe / finish unavailable skip | **`PlaybackEmbedSessionState`** watchdog fields + **`embed/watchdog/*`** events; provider embed hook read **`selectEmbedWatchdog*`**; **`embedWatchdogSyncProbeTimeoutRef`** still holds the sync-probe handle. |
| ~~tab-visible recovery mirror~~ (**7b** ✓) | 250ms audible re-confirm + deferred watchdog arm after `visibilitychange` | **`embed/tab-visible/*`** session events + [`playbackEmbedTabVisibleRecovery.ts`](../../src/utils/playbackEmbedTabVisibleRecovery.ts) schedule/honor helpers; **`embedTabVisibleSyncConfirmTimeoutRef`** / **`embedWatchdogAfterTabVisibleTimeoutRef`** remain browser timer handles only. |
| `embedLoadingCapConfirmRetryTimeoutRef` | Loading-cap confirm retry | Timer handle in provider until a later slice colocates loading-cap with session. |
| `lastInfoDeliveryCurrentTimeRef`, `lastYoutubeEmbedPlayerStateRef` | Confirm-at-skip and gate inputs | Phase 6: treat as **ephemeral signal refs** (iframe boundary only), not session; never duplicate into provider for new features. |
| `embedYoutubePlayerReadyVideoIdRef` | `onReady` vs load-started ordering | Merge into session `loadVideoId` + event `embed/youtube-ready` or derive from iframe hook only. |
| `matchedActiveVideoIdRef`, `lastSyncedActiveVideoIdRef`, `embedVideoIdRef`, `activeVideoIdRef` | Queue ↔ embed alignment | **Queue/presentation** — stay out of embed session; document as `playbackSessionState` + presentation refs (already tested in queue-advance / similar-queue specs). |

### Confirm and sync entry points (duplicate policy)

Today **audible confirm** can run from:

1. Embed hook — `tryConfirmAudibleEmbedPlayback` → `tryConfirmPlaybackEmbedFromSignal` + `shouldAllowAudibleEmbedPlaybackConfirm` ([`useReleasePlaybackYoutubeEmbed.hook.ts`](../../src/hooks/useReleasePlaybackYoutubeEmbed.hook.ts)).
2. Provider — `confirmEmbedPlaybackIfAudible` (same gate + optional watchdog-progress + confirm-gate-missing player state) ([`useReleasePlaybackProviderImpl.hook.ts`](../../src/hooks/useReleasePlaybackProviderImpl.hook.ts)).
3. Provider — loading-cap timeout, tab-visible recovery, watchdog tick / sync-probe recheck, `notifyPlaybackVideoLoadStarted` same-upload branch.

**Lean-out (Phase 6):** **`tryAllowAudibleEmbedPlaybackConfirm`** in [`releasePlaybackEmbedConfirm.ts`](../../src/utils/releasePlaybackEmbedConfirm.ts) wraps **`tryConfirmPlaybackEmbedFromSignal`** (audible + optional watchdog-progress) and **`shouldAllowAudibleEmbedPlaybackConfirm`** — provider (`includeWatchdogProgressSignal: true`) and embed hook (iframe **`audibleSignal`** fields) call it; side effects stay at each call site. No new branch-specific confirm rules in the provider body.

**Iframe sync** (`requestYoutubeEmbedPlaybackSync` / `syncYoutubeEmbedPlaybackProgress`) is invoked from: progress poll, audible-unconfirmed poll, tab-visible recovery, load-started (new upload), post-confirm handshake, watchdog sync-probe. Map changes against invariant *tryConfirmAudibleEmbedPlayback* row — dock scrub must stay live after confirm.

### Vertical slice: release modal → first track play (cold)

User clicks a **track row** in `ReleaseModal` (collection workspace, detail often already loaded). Happy path for global queue + persistent iframe:

```mermaid
sequenceDiagram
  participant UI as ReleaseModal track row
  participant QA as playQueueItem
  participant SS as playbackSessionState
  participant ES as playbackEmbedSession
  participant PY as PersistentYoutubeIframe
  participant EH as useReleasePlaybackYoutubeEmbed
  participant PR as ProviderImpl watchdog confirm

  UI->>QA: startPlayback / playQueueItem autoplay
  QA->>SS: PLAY_QUEUE_ITEM
  QA->>QA: shouldBeginPlaybackVideoUiLoading → beginPlaybackVideoUiLoading
  QA->>ES: embed/ui-loading/began + target-set
  QA->>QA: pendingPlayFromGesture, syncEmbedForQueueItem / prefetch
  PY->>PR: notifyPlaybackVideoLoadStarted(videoId)
  PR->>ES: embed/imperative-load/started, embed/load/started
  PR->>PR: armEmbedStartWatchdog (if not confirmEmbedPlaybackIfAudible)
  EH->>EH: iframe listening → infoDelivery / PLAYING
  EH->>EH: tryConfirmAudibleEmbedPlayback
  EH->>PR: onEmbedPlaybackConfirmed → confirmEmbedPlayback
  PR->>ES: embed/playback/confirmed, clear UI loading
```

**Files to open for this slice (ordered):**

1. [`useReleasePlaybackQueueActions.hook.ts`](../../src/hooks/useReleasePlaybackQueueActions.hook.ts) — `playQueueItem` (`beginPlaybackVideoUiLoading`, `pendingPlayFromGestureRef`, embed prep).
2. [`PersistentYoutubeIframe.component.tsx`](../../src/components/PersistentYoutubeIframe/PersistentYoutubeIframe.component.tsx) — ref callback load, `notifyPlaybackVideoLoadStarted` before/after `syncIframeToVideoId`.
3. [`useReleasePlaybackProviderImpl.hook.ts`](../../src/hooks/useReleasePlaybackProviderImpl.hook.ts) — `notifyPlaybackVideoLoadStarted`, `confirmEmbedPlaybackIfAudible`, `armEmbedStartWatchdog`.
4. [`useReleasePlaybackYoutubeEmbed.hook.ts`](../../src/hooks/useReleasePlaybackYoutubeEmbed.hook.ts) — message listener, polls, `tryConfirmAudibleEmbedPlayback`.

**E2E contract for this slice:** [`authenticated-embed-watchdog.spec.ts`](../../e2e/authenticated-embed-watchdog.spec.ts) (`syncConfirm`, normal/delayed confirm), smoke [`authenticated-playback-queue-advance.spec.ts`](../../e2e/authenticated-playback-queue-advance.spec.ts) (modal play + `playNext`; **`after onError on first dual-track upload, queue advance confirms second upload without watchdog skip`** pairs *after unavailable skip advances the queue, does not skip audible playback on the next track*). Invariant rows: *Gesture cold start*, *Presentation-ready*, *Confirm from PLAYING / infoDelivery* in [playback-embed-invariants.md](playback-embed-invariants.md).

### Ranked lean-out backlog (stack suggestions)

| Priority | Phase | Branch example | Work | Proof |
| -------- | ----- | -------------- | ---- | ----- |
| P0 | **6a** ✓ | `cursor/playback-embed-unified-confirm-58a4` | **`tryAllowAudibleEmbedPlaybackConfirm`** — provider + embed hook share confirm timing + alignment gate. | [`releasePlaybackEmbedConfirm.spec.ts`](../../src/utils/releasePlaybackEmbedConfirm.spec.ts); [`releasePlayback.context.embedConfirm.spec.tsx`](../../src/context/releasePlayback.context.embedConfirm.spec.tsx); embed hook spec. |
| P0 | **6b** ✓ | `cursor/playback-embed-drop-confirmed-ref-58a4` | Dropped `embedPlaybackConfirmedRef` mirror — provider + embed hook read **`selectEmbedPlaybackConfirmed(embedSessionRef.current)`**; **`syncPlaybackEmbedSessionRefs`** no longer copies `embedConfirmed`. | [`syncPlaybackEmbedSessionRefs.spec.ts`](../../src/utils/syncPlaybackEmbedSessionRefs.spec.ts); embed hook spec; playback e2e smoke unchanged. |
| P1 | **7a** ✓ | `cursor/playback-embed-watchdog-session-58a4` | Watchdog target video, armed delay, sync-probe, rearm count, and presentation grace live on **`playbackEmbedSession`**; provider dispatches **`embed/watchdog/*`** (skip telemetry latch refs unchanged). | [`releasePlayback.context.watchdog.spec.tsx`](../../src/context/releasePlayback.context.watchdog.spec.tsx); [`playbackEmbedSession.spec.ts`](../../src/utils/playbackEmbedSession.spec.ts). |
| P1 | **7b** ✓ | `cursor/playback-embed-tab-visible-session-58a4` | Tab-visible recovery schedules via **`embed/tab-visible/*`** (epoch + due times); provider timers honor session before confirm/watchdog arm. | [`releasePlayback.context.hiddenTab.spec.tsx`](../../src/context/releasePlayback.context.hiddenTab.spec.tsx); [`playbackEmbedTabVisibleRecovery.spec.ts`](../../src/utils/playbackEmbedTabVisibleRecovery.spec.ts). |
| P2 | **8** ✓ | `cursor/playback-embed-delete-legacy-confirm-58a4` | [`releasePlaybackEmbedConfirm.ts`](../../src/utils/releasePlaybackEmbedConfirm.ts) keeps **`tryAllowAudibleEmbedPlaybackConfirm`** + intent/transport helpers only; timers and signal gates import **`playbackEmbedSession`** directly. | `pnpm knip:ci`; [`releasePlaybackEmbedConfirm.spec.ts`](../../src/utils/releasePlaybackEmbedConfirm.spec.ts). |
| P2 | **9** | `cursor/playback-provider-split-58a4` | Extract **non-embed** provider surfaces (`useReleasePlaybackQueueActions` already separate) — optional `usePlaybackEmbedOrchestration` hook file for watchdog+load only; **provider impl targets &lt;1k lines**. | No behavior change; same context spec suite. |

**Explicit non-goals for lean-out:** shrinking [`playbackSessionState.ts`](../../src/utils/playbackSessionState.ts) queue semantics; removing MSW E2E mocks; merging context spec files back together.

### Over-engineering checks (use during review)

When a PR touches embed playback, ask:

1. **Does this add a ref?** → Requires a session event or a row in the matrix above.
2. **Does this call `tryConfirmPlaybackEmbedFromSignal` from a third code path?** → Fold into shared confirm helper (P0).
3. **Does this add a poll or timeout?** → Name which invariant needs it; can session selector replace it?
4. **Does telemetry (`resolveEmbedConfirmGateMissingAtSkip`, Sentry shapes) change confirm?** → Telemetry should observe session, not fork confirm rules.

Update this section when a phase lands (check off P0/P1 items, adjust line counts).
