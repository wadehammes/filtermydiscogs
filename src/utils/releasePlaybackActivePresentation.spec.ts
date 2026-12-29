import { describe, expect, it } from "@jest/globals";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { resolvePlaybackVideoUiLoadingTimeoutMs } from "src/utils/playbackEmbedStartWatchdog";
import { buildReleasePlaybackMatchIndex } from "src/utils/releasePlayback";
import * as releasePlaybackActivePresentation from "src/utils/releasePlaybackActivePresentation";
import {
  doesPlaybackVideoUiLoadingTargetMatch,
  isEmbedAlignedForLoadingPlaybackConfirm,
  resolveActivePlaybackTitle,
  resolveActivePlaybackTrackTitle,
  resolveActivePlaybackVideo,
  resolveActiveTrackPosition,
  resolveActiveVideoId,
  resolveCommittedSessionEmbedVideoId,
  resolveDockPlaybackVideoId,
  resolveIsDockProgressChromeVisible,
  resolveIsPlaybackReady,
  resolveNeedsPlaybackVideoSwitch,
  resolvePlaybackVideoId,
  resolvePlayingUploadVideoId,
  resolvePresentationActiveVideoId,
  shouldAllowAudibleEmbedPlaybackConfirm,
  shouldBeginPlaybackVideoUiLoading,
  shouldClearPlaybackVideoTransition,
} from "src/utils/releasePlaybackActivePresentation";

describe("releasePlaybackActivePresentation", () => {
  it("resolvePresentationActiveVideoId prefers a user override over the matched Discogs video id", () => {
    expect(resolvePresentationActiveVideoId("discogs-id", "override-id")).toBe(
      "override-id",
    );
    expect(resolvePresentationActiveVideoId("discogs-id", "  ")).toBe(
      "discogs-id",
    );
    expect(resolvePresentationActiveVideoId(null, null)).toBeNull();
  });

  it("resolvePresentationActiveVideoId falls back to embedVideoId when restore or startPlayback supplied an explicit embed id", () => {
    expect(
      resolvePresentationActiveVideoId(null, null, "persisted-embed-id"),
    ).toBe("persisted-embed-id");
    expect(resolvePresentationActiveVideoId(null, undefined, "  ")).toBeNull();
    expect(
      resolvePresentationActiveVideoId("discogs-id", "override-id", "embed-id"),
    ).toBe("override-id");
  });

  it("resolvePresentationActiveVideoId prefers embedVideoId over matched Discogs when the override map entry is temporarily missing", () => {
    expect(
      resolvePresentationActiveVideoId("te2jJncBVG4", undefined, "overrid1234"),
    ).toBe("overrid1234");
  });

  it("resolvePresentationActiveVideoId uses matched Discogs id when embed is not set yet", () => {
    expect(resolvePresentationActiveVideoId("te2jJncBVG4", null, null)).toBe(
      "te2jJncBVG4",
    );
  });

  it("resolvePlayingUploadVideoId prefers lastSynced over activeVideoId and ignores blanks", () => {
    expect(
      resolvePlayingUploadVideoId({
        lastSyncedActiveVideoId: "abc12345678",
        activeVideoId: "te2jJncBVG4",
      }),
    ).toBe("abc12345678");
    expect(
      resolvePlayingUploadVideoId({
        lastSyncedActiveVideoId: "  ",
        activeVideoId: "abc12345678",
      }),
    ).toBe("abc12345678");
    expect(
      resolvePlayingUploadVideoId({
        lastSyncedActiveVideoId: null,
        activeVideoId: null,
      }),
    ).toBeNull();
  });

  it("resolveIsDockProgressChromeVisible is true when the mini player is visible and a dock video id exists", () => {
    expect(
      resolveIsDockProgressChromeVisible({
        isMiniPlayerVisible: true,
        playbackVideoId: "abc12345678",
      }),
    ).toBe(true);
    expect(
      resolveIsDockProgressChromeVisible({
        isMiniPlayerVisible: false,
        playbackVideoId: "abc12345678",
      }),
    ).toBe(false);
  });

  it("resolveIsPlaybackReady is ready when transport is active and a playback video id is resolved", () => {
    expect(
      resolveIsPlaybackReady({
        isPlaying: true,
        playbackVideoId: "abc12345678",
      }),
    ).toBe(true);
  });

  it("resolveIsPlaybackReady is not ready without transport or a resolved playback video id", () => {
    expect(
      resolveIsPlaybackReady({
        isPlaying: false,
        playbackVideoId: "abc12345678",
      }),
    ).toBe(false);
    expect(
      resolveIsPlaybackReady({
        isPlaying: true,
        playbackVideoId: null,
      }),
    ).toBe(false);
  });

  it("resolveDockPlaybackVideoId prefers the committed dock target before session embed ids", () => {
    expect(
      resolveDockPlaybackVideoId({
        playbackDockTargetVideoId: "docktarget12345",
        pendingTrackPosition: "A1",
        pendingPreviewVideoUri: null,
        embedVideoId: null,
        activeVideoId: null,
        nowPlayingYoutubeVideoId: "abc12345678",
        playbackVideoUiLoadingTargetId: null,
      }),
    ).toBe("docktarget12345");
  });

  it("resolveDockPlaybackVideoId falls back to now-playing queue youtube before embed ids bind", () => {
    expect(
      resolveDockPlaybackVideoId({
        pendingTrackPosition: "A1",
        pendingPreviewVideoUri: null,
        embedVideoId: null,
        activeVideoId: null,
        nowPlayingYoutubeVideoId: "abc12345678",
        playbackVideoUiLoadingTargetId: null,
      }),
    ).toBe("abc12345678");
  });

  it("resolvePlaybackVideoId uses the transition target while queue advance is settling", () => {
    expect(
      resolvePlaybackVideoId({
        transitionTargetVideoId: "abc12345678",
        pendingTrackPosition: null,
        pendingPreviewVideoUri: null,
        embedVideoId: "abc12345678",
        activeVideoId: "te2jJncBVG4",
      }),
    ).toBe("abc12345678");
  });

  it("shouldBeginPlaybackVideoUiLoading is true when the same upload replays the active track with force reload", () => {
    expect(
      shouldBeginPlaybackVideoUiLoading({
        hasQueueItem: true,
        preparedEmbedVideoId: "shared-id",
        activeVideoId: "shared-id",
        replaySameTrack: true,
        forceEmbedReload: true,
      }),
    ).toBe(true);
  });

  it("shouldBeginPlaybackVideoUiLoading is false when the same upload replays without force reload", () => {
    expect(
      shouldBeginPlaybackVideoUiLoading({
        hasQueueItem: true,
        preparedEmbedVideoId: "shared-id",
        activeVideoId: "shared-id",
        replaySameTrack: true,
        forceEmbedReload: false,
      }),
    ).toBe(false);
  });

  it("resolveNeedsPlaybackVideoSwitch returns true when replaying the same track with a new prepared upload", () => {
    expect(
      resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId: "next-id",
        activeVideoId: "prev-id",
        replaySameTrack: true,
      }),
    ).toBe(true);
  });

  it("shouldBeginPlaybackVideoUiLoading is true when the queue item has no prepared embed id yet", () => {
    expect(
      shouldBeginPlaybackVideoUiLoading({
        hasQueueItem: true,
        preparedEmbedVideoId: null,
        activeVideoId: "prev-id",
      }),
    ).toBe(true);
  });

  it("shouldBeginPlaybackVideoUiLoading is false for same-upload queue rows and true when the upload changes", () => {
    expect(
      shouldBeginPlaybackVideoUiLoading({
        hasQueueItem: true,
        preparedEmbedVideoId: "shared-id",
        activeVideoId: "shared-id",
      }),
    ).toBe(false);
    expect(
      shouldBeginPlaybackVideoUiLoading({
        hasQueueItem: true,
        preparedEmbedVideoId: "next-id",
        activeVideoId: "prev-id",
      }),
    ).toBe(true);
    expect(
      shouldBeginPlaybackVideoUiLoading({
        hasQueueItem: false,
        preparedEmbedVideoId: null,
        activeVideoId: "prev-id",
      }),
    ).toBe(true);
  });

  it("shouldAllowAudibleEmbedPlaybackConfirm requires alignment while video UI loading is active", () => {
    expect(
      shouldAllowAudibleEmbedPlaybackConfirm({
        signalConfirmed: true,
        isPlaybackVideoUiLoading: true,
        loadingTargetVideoId: "next-id",
        activeVideoId: "prev-id",
        embedVideoId: "prev-id",
        transitionTargetVideoId: null,
        watchdogVideoId: null,
      }),
    ).toBe(false);
    expect(
      shouldAllowAudibleEmbedPlaybackConfirm({
        signalConfirmed: true,
        isPlaybackVideoUiLoading: true,
        loadingTargetVideoId: "next-id",
        activeVideoId: "prev-id",
        embedVideoId: "next-id",
        transitionTargetVideoId: "next-id",
        watchdogVideoId: "next-id",
      }),
    ).toBe(true);
    expect(
      shouldAllowAudibleEmbedPlaybackConfirm({
        signalConfirmed: false,
        isPlaybackVideoUiLoading: true,
        loadingTargetVideoId: "next-id",
        activeVideoId: "prev-id",
        embedVideoId: "next-id",
        transitionTargetVideoId: null,
        watchdogVideoId: "next-id",
      }),
    ).toBe(false);
    expect(
      shouldAllowAudibleEmbedPlaybackConfirm({
        signalConfirmed: true,
        isPlaybackVideoUiLoading: false,
        loadingTargetVideoId: "next-id",
        activeVideoId: "prev-id",
        embedVideoId: "prev-id",
        transitionTargetVideoId: null,
        watchdogVideoId: null,
      }),
    ).toBe(true);
  });

  it("shouldAllowAudibleEmbedPlaybackConfirm when infoDelivery shows progress while video UI loading is misaligned", () => {
    expect(
      shouldAllowAudibleEmbedPlaybackConfirm({
        signalConfirmed: true,
        isPlaybackVideoUiLoading: true,
        loadingTargetVideoId: "next-id",
        activeVideoId: "prev-id",
        embedVideoId: "prev-id",
        transitionTargetVideoId: null,
        watchdogVideoId: null,
        lastInfoDeliveryCurrentTime: 12.4,
      }),
    ).toBe(true);
  });

  it("shouldAllowAudibleEmbedPlaybackConfirm aligns via matchedActiveVideoId when presentation activeVideoId is stale", () => {
    expect(
      shouldAllowAudibleEmbedPlaybackConfirm({
        signalConfirmed: true,
        isPlaybackVideoUiLoading: true,
        loadingTargetVideoId: "next-id",
        activeVideoId: "stale-presentation-id",
        matchedActiveVideoId: "next-id",
        embedVideoId: "next-id",
        transitionTargetVideoId: "next-id",
        watchdogVideoId: "next-id",
      }),
    ).toBe(true);
  });

  it("isEmbedAlignedForLoadingPlaybackConfirm accepts watchdog embed id when session ids lag", () => {
    expect(
      isEmbedAlignedForLoadingPlaybackConfirm({
        loadingTargetVideoId: "next-id",
        activeVideoId: "prev-id",
        embedVideoId: "next-id",
        transitionTargetVideoId: null,
        watchdogVideoId: "next-id",
      }),
    ).toBe(true);
  });

  it("isEmbedAlignedForLoadingPlaybackConfirm accepts watchdog id matching activeVideoId when embedVideoId still shows the Discogs match", () => {
    expect(
      isEmbedAlignedForLoadingPlaybackConfirm({
        loadingTargetVideoId: "override-id",
        activeVideoId: "override-id",
        embedVideoId: "discogs-id",
        transitionTargetVideoId: null,
        watchdogVideoId: "override-id",
      }),
    ).toBe(true);
  });

  it("isEmbedAlignedForLoadingPlaybackConfirm prefers committed embed id over stale matchedActiveVideoId while loading", () => {
    expect(
      isEmbedAlignedForLoadingPlaybackConfirm({
        loadingTargetVideoId: "next-id",
        activeVideoId: "next-id",
        matchedActiveVideoId: "prev-id",
        embedVideoId: "next-id",
        transitionTargetVideoId: null,
        watchdogVideoId: "next-id",
      }),
    ).toBe(true);
  });

  it("isEmbedAlignedForLoadingPlaybackConfirm prefers matchedActiveVideoId over presentation activeVideoId when embedVideoId is ahead", () => {
    expect(
      isEmbedAlignedForLoadingPlaybackConfirm({
        loadingTargetVideoId: "next-id",
        activeVideoId: "stale-presentation-id",
        matchedActiveVideoId: "next-id",
        embedVideoId: "next-id",
        transitionTargetVideoId: "next-id",
        watchdogVideoId: "next-id",
      }),
    ).toBe(true);
  });

  it("doesPlaybackVideoUiLoadingTargetMatch accepts embed or transition ids while session activeVideoId lags", () => {
    expect(
      doesPlaybackVideoUiLoadingTargetMatch({
        loadingTargetVideoId: "next-id",
        activeVideoId: "prev-id",
        embedVideoId: "next-id",
        transitionTargetVideoId: null,
      }),
    ).toBe(true);
    expect(
      doesPlaybackVideoUiLoadingTargetMatch({
        loadingTargetVideoId: "next-id",
        activeVideoId: "prev-id",
        embedVideoId: null,
        transitionTargetVideoId: "next-id",
      }),
    ).toBe(true);
    expect(
      doesPlaybackVideoUiLoadingTargetMatch({
        loadingTargetVideoId: "next-id",
        activeVideoId: "prev-id",
        embedVideoId: "other-id",
        transitionTargetVideoId: null,
      }),
    ).toBe(false);
  });

  it("resolveCommittedSessionEmbedVideoId prefers matched upload id, then last sync, then embed ref", () => {
    expect(
      resolveCommittedSessionEmbedVideoId({
        matchedActiveVideoId: " matched ",
        lastSyncedActiveVideoId: "sync-id",
        embedVideoId: "embed-id",
      }),
    ).toBe("matched");
    expect(
      resolveCommittedSessionEmbedVideoId({
        matchedActiveVideoId: null,
        lastSyncedActiveVideoId: "sync-id",
        embedVideoId: "embed-id",
      }),
    ).toBe("sync-id");
    expect(
      resolveCommittedSessionEmbedVideoId({
        matchedActiveVideoId: null,
        lastSyncedActiveVideoId: null,
        embedVideoId: "embed-id",
      }),
    ).toBe("embed-id");
  });

  it("resolveNeedsPlaybackVideoSwitch is true when force reload is required on the same upload after unavailable skip", () => {
    expect(
      resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId: "abc12345678",
        activeVideoId: "abc12345678",
        replaySameTrack: false,
        forceEmbedReload: true,
      }),
    ).toBe(true);
  });

  it("resolveNeedsPlaybackVideoSwitch is false when replaying the active track on the same upload without force reload", () => {
    expect(
      resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId: "abc12345678",
        activeVideoId: "abc12345678",
        replaySameTrack: true,
        forceEmbedReload: false,
      }),
    ).toBe(false);
    expect(
      resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId: "abc12345678",
        activeVideoId: "abc12345678",
        replaySameTrack: true,
        forceEmbedReload: true,
      }),
    ).toBe(true);
  });

  it("resolveNeedsPlaybackVideoSwitch is true when the prepared upload differs from the active upload", () => {
    expect(
      resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId: "abc12345678",
        activeVideoId: "te2jJncBVG4",
      }),
    ).toBe(true);
    expect(
      resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId: "abc12345678",
        activeVideoId: "abc12345678",
      }),
    ).toBe(false);
    expect(
      resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId: "abc12345678",
        activeVideoId: null,
      }),
    ).toBe(true);
    expect(
      resolveNeedsPlaybackVideoSwitch({
        preparedEmbedVideoId: "abc12345678",
        activeVideoId: "abc12345678",
        isPlaybackEmbedMounted: false,
      }),
    ).toBe(true);
  });

  it("shouldBeginPlaybackVideoUiLoading is true when the committed upload matches but the embed iframe is not mounted", () => {
    expect(
      shouldBeginPlaybackVideoUiLoading({
        hasQueueItem: true,
        preparedEmbedVideoId: "shared-id",
        activeVideoId: "shared-id",
        isPlaybackEmbedMounted: false,
      }),
    ).toBe(true);
  });

  it("shouldClearPlaybackVideoTransition clears when active video matches the target and nothing is pending", () => {
    expect(
      shouldClearPlaybackVideoTransition({
        transitionTargetVideoId: "abc12345678",
        activeVideoId: "abc12345678",
        pendingTrackPosition: null,
        pendingPreviewVideoUri: null,
      }),
    ).toBe(true);
    expect(
      shouldClearPlaybackVideoTransition({
        transitionTargetVideoId: "abc12345678",
        activeVideoId: "te2jJncBVG4",
        pendingTrackPosition: "B1",
        pendingPreviewVideoUri: null,
      }),
    ).toBe(false);
  });

  it("resolvePlaybackVideoId prefers the embed override while a pending track is resolving", () => {
    expect(
      resolvePlaybackVideoId({
        pendingTrackPosition: "A1",
        pendingPreviewVideoUri: null,
        embedVideoId: "embed-id",
        activeVideoId: "active-id",
      }),
    ).toBe("embed-id");
  });

  it("resolvePlaybackVideoId falls back to the active track video when idle", () => {
    expect(
      resolvePlaybackVideoId({
        pendingTrackPosition: null,
        pendingPreviewVideoUri: null,
        embedVideoId: null,
        activeVideoId: "active-id",
      }),
    ).toBe("active-id");
  });

  it("resolvePlaybackVideoId uses active track video id when idle and falls back to embed when active is missing", () => {
    expect(
      resolvePlaybackVideoId({
        pendingTrackPosition: null,
        pendingPreviewVideoUri: null,
        embedVideoId: "abc12345678",
        activeVideoId: "abc12345678",
      }),
    ).toBe("abc12345678");
    expect(
      resolvePlaybackVideoId({
        pendingTrackPosition: null,
        pendingPreviewVideoUri: null,
        embedVideoId: "embed-fallback-id",
        activeVideoId: null,
      }),
    ).toBe("embed-fallback-id");
  });

  it("resolveActivePlaybackTitle uses preview video title during release preview playback", () => {
    expect(
      resolveActivePlaybackTitle({
        isReleasePreview: true,
        previewTitle: "Full album",
        trackTitle: "Track one",
      }),
    ).toBe("Full album");
  });

  it("resolveActivePlaybackTrackTitle prefers the queue item title override while the tracklist index is stale", () => {
    expect(
      resolveActivePlaybackTrackTitle({
        activeTrackTitle: "Gaia",
        playbackTrackTitleOverride: "Moodita",
      }),
    ).toBe("Moodita");
  });

  it("resolveActivePlaybackTrackTitle falls back to the resolved tracklist title when no override is set", () => {
    expect(
      resolveActivePlaybackTrackTitle({
        activeTrackTitle: "Gaia",
        playbackTrackTitleOverride: null,
      }),
    ).toBe("Gaia");
  });

  it("resolveActiveTrackPosition hides track position during preview playback", () => {
    expect(
      resolveActiveTrackPosition({
        isReleasePreview: true,
        trackPosition: "A1",
      }),
    ).toBeNull();
  });

  it("resolveActivePlaybackVideo prefers preview video over track matches", () => {
    const preview = discogsVideoFactory.build({ title: "Preview" });
    const track = discogsTrackFactory.build({
      position: "A1",
      title: "Track",
    });
    const videos = [discogsVideoFactory.build()];
    const playbackMatchIndex = buildReleasePlaybackMatchIndex([track], videos);

    expect(
      resolveActivePlaybackVideo({
        previewVideo: preview,
        activeTrack: track,
        videos,
        playbackMatchIndex,
      }),
    ).toBe(preview);
  });

  it("resolveActivePlaybackVideo matches a video for the active track when not previewing", () => {
    const track = discogsTrackFactory.untitled({
      position: "A1",
      duration: "5:50",
    });
    const videos = [
      discogsVideoFactory.youtube({
        uri: "https://www.youtube.com/watch?v=abc12345678",
        title: "Vedit - Track 1 (Vedit 01)",
        duration: 347,
      }),
    ];
    const playbackMatchIndex = buildReleasePlaybackMatchIndex([track], videos);

    expect(
      resolveActivePlaybackVideo({
        previewVideo: null,
        activeTrack: track,
        videos,
        playbackMatchIndex,
      }),
    ).toEqual(videos[0]);
  });

  it("resolveActiveVideoId parses YouTube id from the active video uri", () => {
    const video = discogsVideoFactory.youtube({
      uri: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    });

    expect(resolveActiveVideoId(video)).toBe("dQw4w9WgXcQ");
  });

  it("resolveActiveVideoId returns null when there is no active video", () => {
    expect(resolveActiveVideoId(null)).toBeNull();
  });

  it("when video UI loading timeout is needed, resolvePlaybackVideoUiLoadingTimeoutMs replaces the removed module constant", () => {
    expect(
      "PLAYBACK_VIDEO_UI_LOADING_TIMEOUT_MS" in
        releasePlaybackActivePresentation,
    ).toBe(false);
    expect(resolvePlaybackVideoUiLoadingTimeoutMs()).toBeGreaterThan(0);
  });
});
