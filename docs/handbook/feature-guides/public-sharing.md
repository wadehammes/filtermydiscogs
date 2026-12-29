# Public sharing: playlists, crates, and release pages

## What users experience

- Anyone with a link can open **`/playlist/[id]`**, **`/crate/[id]`**, or **`/release/[id]`** without signing in.
- Playback (YouTube embeds) works on those pages via a dedicated shell.
- Playlist track rows may show cover art immediately, after a short wait, or as a pulse placeholder—depending on whether we already stored a snapshot.

## Moving parts

| Route | Data loader | Client hook / UI |
| ----- | ----------- | ---------------- |
| `/playlist/[id]` | [`getPublicPlaylistForPage`](../../../src/lib/public-playlist.server.ts) → [`loadPublicPlaylist`](../../../src/lib/public-playlist-load.server.ts) | [`usePublicPlaylistQuery`](../../../src/hooks/queries/usePublicPlaylistQuery.ts), [`usePublicPlaylistReleases`](../../../src/hooks/usePublicPlaylistReleases.hook.ts) |
| `/crate/[id]` | Public crate server helpers + `usePublicCrateQuery` | [`PublicCrateClient`](../../../src/components/PublicCrate/PublicCrateClient.component.tsx) |
| `/release/[id]` | [`loadPublicReleaseDiscogsDetailForPage`](../../../src/lib/public-release-discogs-detail.server.ts) (e2e catalog ids via [`getE2eDemoPublicReleaseDetail`](../../../src/lib/public-share-e2e.server.ts) and static [`getE2ePublicReleaseDetailById`](../../../src/lib/public-share-e2e-release-detail.ts) fixtures when mock embed is on) | [`PublicReleasePage`](../../../src/components/PublicReleasePage/PublicReleasePage.component.tsx) |

Playback: logged-out visitors use [`PublicSharePlaybackShell`](../../../src/components/PublicSharePlaybackShell/PublicSharePlaybackShell.component.tsx) (playback providers plus a fixed full-viewport overlay portal for release modals); signed-in users share the same provider via [`AuthenticatedProvidersGate`](../../../src/components/AuthenticatedProvidersGate.component.tsx). See [playback.md](playback.md).

Public modal open from URL or grid click prefetches **`GET /api/release/:id?publicShare=1`** (same consumer lane as [`usePublicReleaseModalReleaseDetailQuery`](../../../src/components/ReleaseModal/usePublicReleaseModalReleaseDetailQuery.hook.ts) and [`PublicReleaseSummaryHero`](../../../src/components/PublicReleaseSummaryHero/PublicReleaseSummaryHero.component.tsx)) so stale OAuth cookies do not prime the wrong React Query cache entry or mix OAuth/private cache with tracklist fetches.

## Decisions & rationale

### Fast SSR with `snapshotsOnly` (default)

**Decision:** Cached playlist SSR and default `GET /api/playlists/public/[id]` use `discogsHydration: "snapshotsOnly"`—Postgres + JSON snapshots only, **no live Discogs** on the hot path.

**Why:**

- Public HTML is built with **`"use cache: remote"`** (~5 minute revalidate; shared per playlist/crate id across serverless instances). Sequential Discogs fetches per view would block TTFB and compete for the shared throttle queue.
- We already store enough structure in **`crate_releases`** and **`playlist_release_snapshots`** to render most rows when snapshots are warm.

**Tradeoff:** Rows without snapshot art depend on a **client** batch (`POST /api/release/batch`) after hydrate—users may see pulse placeholders briefly. Each batch runs **sequential** Discogs fetches (one throttle slot per batch, max **12** ids per request, **90s** server cap with partial maps), so TTFB can reach **tens of seconds** when many unique releases lack art—normal for the proxy, not a hung browser.

**`snapshotsOnly` server cap:** [`loadPublicPlaylist`](../../../src/lib/public-playlist-load.server.ts) may call [`backfillMissingDisplayArtInSnapshotMap`](../../../src/lib/public-playlist-discogs.server.ts) (at most **`PUBLIC_PLAYLIST_MISSING_ART_BACKFILL_MAX_RELEASE_IDS`** Discogs ids per load) and persist warmed rows so repeat views skip batch. Long-tail rows may still use client batch.

**Client hydrate:** [`usePublicPlaylistReleases`](../../../src/hooks/usePublicPlaylistReleases.hook.ts) runs **`useHydrateDiscogsReleaseDetails`** whenever unique release ids still need art (including while the playback dock is visible) so **Next track** can resolve Discogs embeds after **Play All**. Explicit row picks map the clicked payload row and the remaining payload rows to queue items (**[`mapPublicPlaylistClickedRowPlayback`](../../../src/utils/mapPublicPlaylistClickedRowPlayback.ts)**) and call **`startPlayback`** with **`startQueueItem`**, **`upcomingQueue`**, and **`rebuildAlbumQueue: false`**. **Play All** maps the first playable payload row the same way. Public playlist rows keep saved YouTube ids when the release is already in the payload map. Queue-advance paths (**Next** / **Previous** / dock queue index) pass **`sameUploadQueueAdvance`**. Smoke **`rapid row clicks`** (same spec) asserts the last picked row is now playing after **`expectE2ePlaybackReadyAfterQueueAdvance`**; full-suite dock/queue badge cases stay in the row-switch and **Play All** / **Next** specs. [`PublicPlaylistClient`](../../../src/components/PublicPlaylist/PublicPlaylist.component.tsx) maps SSR **`apiReleases`**, not client-merged releases.

### Optional `discogsHydration: full` (ops / backfill)

**Decision:** Public GET accepts `?discogsHydration=full` to run [`hydratePublicPlaylistReleases`](../../../src/lib/public-playlist-discogs.server.ts) and optionally persist snapshots—not used by default client refetch.

**Why:** Backfill and admin-style warming without changing the default UX contract for every visitor.

### Client batch only for releases still missing art

**Decision:** [`collectUniquePlaylistDiscogsReleaseIdsNeedingArtHydration`](../../../src/utils/discogsReleaseArt.ts) batches ids that have a Discogs release id but no thumb/cover on the merged release object.

**Why:** Avoids refetching covers we already have in snapshot JSON; dedupes ids across many tracks on the same album.

### `UserTrack.discogs_release_id` is necessary but not sufficient

**Decision:** Track rows carry `discogs_release_id`, but the UI reads **`DiscogsRelease.basic_information`** from the per-instance map—not the id alone.

**Why:** Titles, artists, and image URLs live on the release snapshot/detail object. Legacy rows may still have `null` ids until backfill from a snapshot row on load.

**Future improvement (documented intent):** Backfill **`playlist_release_snapshots`** (and crate snapshots) with `cover_image` so `snapshotsOnly` first paint rarely needs client batch. See [crates-and-playlists.md](crates-and-playlists.md).

## Code snapshot: server load mode

```ts
// loadPublicPlaylist — discogsHydration branch
const discogsHydration = options?.discogsHydration ?? "snapshotsOnly";

const releases =
  discogsHydration === "snapshotsOnly"
    ? buildPublicPlaylistReleasesFromSnapshots({
        tracks,
        snapshotsByInstanceId: crateSnapshotsByInstanceId,
      })
    : await hydratePublicPlaylistReleases({
        tracks,
        crateSnapshotsByInstanceId,
      });
```

## Code snapshot: client art gap fill

```ts
// usePublicPlaylistReleases.hook.ts (pattern)
const uniqueDiscogsReleaseIds =
  collectUniquePlaylistDiscogsReleaseIdsNeedingArtHydration(
    tracks,
    apiReleaseByInstanceId,
  );

const { data: hydratedReleaseDetails } = useHydrateDiscogsReleaseDetails({
  releaseIds: uniqueDiscogsReleaseIds,
  enabled: uniqueDiscogsReleaseIds.length > 0,
});
```

Row UI:

```tsx
// PublicPlaylistTrackItem — cover when release has URLs
const imageUrl = release
  ? resolveReleaseDisplayImageUrl(release) || null
  : null;
```

Missing URL → pulse placeholder via [`skeleton-pulse.module.css`](../../../src/styles/modules/skeleton-pulse.module.css) (see [components.md → Public pages](../components.md)).

## Mental model (per track row)

```mermaid
flowchart TD
  A[Track row] --> B{Snapshot in DB with thumb?}
  B -->|yes| C[Show image on first paint]
  B -->|no| D{discogs_release_id known?}
  D -->|yes| E[Client batch POST /api/release/batch]
  E --> F{Discogs OK?}
  F -->|yes| C
  F -->|no| G[Pulse / empty placeholder]
  D -->|no| G
```

## Sentry and client error reporting

| Layer | What is reported |
| ----- | ---------------- |
| Server load / canonical owner | [`reportInfrastructureFailure("public_playlist", …)`](../../../src/lib/sentry/reportInfrastructureFailure.ts) on Postgres / hydration failures ([`public-playlist-load.server.ts`](../../../src/lib/public-playlist-load.server.ts), [`public-playlist.server.ts`](../../../src/lib/public-playlist.server.ts)). |
| Public API routes | [`logSanitizedApiRouteFailure`](../../../src/lib/api-helpers.ts) → [`reportApiRouteFailure`](../../../src/lib/sentry/reportApiRouteFailure.ts) in **`GET/POST /api/playlists/public/[id]/*`**. |
| Playback embed skips / watchdog | [`reportPlaybackSkipToSentry`](../../../src/lib/sentry/reportPlaybackSkip.ts) with tag **`playback.surface`**: **`public_playlist`** from [`usePublicPlaylistPlayback`](../../../src/components/PublicPlaylist/usePublicPlaylistPlayback.hook.ts) row/play-all starts, **`public_release`** from [`usePublicReleaseListenPageState`](../../../src/components/PublicReleasePage/usePublicReleaseListenPageState.hook.tsx) (modal play stays **`release_modal`**). Optional **`playback.public_playlist_id`** when that hook sets [`playbackPublicEngagementPlaylistId`](../../../src/lib/sentry/playbackPublicEngagementPlaylistId.client.ts); listener **Report** flows use [`buildPublicPlaybackVideoReportEntry`](../../../src/utils/buildPublicPlaybackVideoReportEntry.ts). Canonical surface union: [`PlaybackSkipSurface`](../../../src/lib/sentry/playbackSkipSentryDetails.types.ts). |
| Client share helpers | SSR background refetch failures and engagement POST failures: [`reportPublicShareClientFailure`](../../../src/lib/sentry/reportPublicShareClientFailure.ts) (**`public_share.surface`** / **`public_share.operation`** tags) from [`usePublicPlaylistQuery`](../../../src/hooks/queries/usePublicPlaylistQuery.ts) and [`usePublicPlaylistEngagementMutations`](../../../src/hooks/mutations/usePublicPlaylistEngagementMutations.ts). Discogs art batch errors surface through React Query retry; playable rows still use persisted **`youtube_id`** on track rows. |

## E2E smoke (PR CI)

Parity with [`authenticated-release-modal.spec.ts`](../../../e2e/authenticated-release-modal.spec.ts): every surface that opens **`fmdPublicReleaseModal`** should call **`runPublicShareReleaseModalSmoke`** ([`publicShareReleaseModalSmoke.ts`](../../../e2e/helpers/publicShareReleaseModalSmoke.ts)) in the matching **`public-*.spec.ts`** listed in [`smokeSpecs.constants.ts`](../../../e2e/smokeSpecs.constants.ts).

Contract the smoke enforces:

1. Open control works (crate card **`openPublicReleaseModalByTitle`**, playlist artwork **`openPublicReleaseModalByArtwork`**).
2. Successful **`GET /api/release/:id?publicShare=1`** (waited in the open helpers — consumer-backed detail for signed-in or signed-out visitors).
3. **`fmdPublicReleaseModal`** portals into **`PublicSharePlaybackShell`**’s viewport-fixed **`data-playback-overlay-portal`** (above the mini player z-index stack).
4. MSW tracklist + play row visible via **`expectReleaseModalShowsE2eTracklist`**.

Add a smoke row when a new public share route gains a release modal entry point.

## Related reading

- [patterns.md → Public share vs authenticated app](../patterns.md#public-share-vs-authenticated-app)
- [database.md → UserTrack & playlist GET](../database.md)
- [discogs.md → Release detail batching](../discogs.md)