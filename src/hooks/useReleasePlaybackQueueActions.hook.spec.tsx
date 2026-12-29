import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Dispatch } from "react";
import { useReleasePlaybackQueueActions } from "src/hooks/useReleasePlaybackQueueActions.hook";
import { createSimilarQueueMode } from "src/hooks/useReleasePlaybackSimilarQueue.hook";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import { initialPlaybackEmbedSessionState } from "src/utils/playbackEmbedSession";
import type { PlaybackSessionAction } from "src/utils/playbackSessionState";
import { renderHook } from "test-utils";

jest.mock("src/analytics/productAnalyticsEvents", () => ({
  trackPlaybackQueued: jest.fn(),
  trackPlaybackStarted: jest.fn(),
}));

describe("useReleasePlaybackQueueActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  const buildHarness = (bumpAlbumQueueRebuildNonce: () => void) => {
    const dispatchSession = jest.fn() as Dispatch<PlaybackSessionAction>;
    const release = releaseFactory.withDisplayDefaults();
    const queueRef = { current: [] as PlaybackQueueItem[] };
    const releaseRef = { current: release };
    const playbackHistoryRef = { current: [] as PlaybackQueueItem[] };
    const similarQueueModeRef = {
      current: createSimilarQueueMode(true),
    };
    const extendQueueWithSimilarReleasesRef = { current: true };
    const similarQueueGenerationRef = { current: 0 };
    const similarQueueTailToastShownRef = { current: false };
    const queueManuallyExtendedRef = { current: false };
    const similarQueueSuppressedAfterClearRef = { current: false };
    const shouldRebuildAlbumQueueRef = { current: false };
    const awaitingResumeGestureRef = { current: false };
    const pendingPlayFromGestureRef = { current: false };
    const isPlayingRef = { current: false };
    const isPausedRef = { current: false };
    const releaseDetailIdRef = { current: release.basic_information.id };
    const tracksRef = {
      current: [
        discogsTrackFactory.build({
          position: "A1",
          title: "Track A1",
          type_: "track",
        }),
      ],
    };
    const lastSyncedActiveVideoIdRef = { current: null as string | null };
    const matchedActiveVideoIdRef = { current: "te2jJncBVG4" as string | null };
    const activeVideoIdRef = { current: "te2jJncBVG4" as string | null };
    const embedVideoIdRef = { current: null as string | null };
    const activeTrackPositionRef = { current: "A1" as string | null };
    const isReleasePreviewRef = { current: false };
    const playbackSkipSurfaceRef = { current: "unknown" as const };
    const embedSessionRef = { current: initialPlaybackEmbedSessionState };
    const playNextRef = { current: () => {} };
    const extendQueueTailRef = {
      current: async () => false,
    };
    const startPlaybackRef = { current: () => {} };

    const { result } = renderHook(() =>
      useReleasePlaybackQueueActions({
        isPlaybackEmbedMounted: false,
        resetDockEmbedProgress: jest.fn(),
        dispatchSession,
        setNowPlayingQueueItem: jest.fn(),
        setPlaybackDockTargetVideoId: jest.fn(),
        setPlaybackTrackTitleOverride: jest.fn(),
        setShouldAutoplayEmbed: jest.fn(),
        setIsPlaybackEmbedMounted: jest.fn(),
        setPlaybackVideoTransitionTargetId: jest.fn(),
        setPlaybackVideoUiLoadingTargetId: jest.fn(),
        clearPlaybackVideoUiLoading: jest.fn(),
        resetEmbedSession: jest.fn(),
        beginPlaybackVideoUiLoading: jest.fn(),
        markEmbedTrackSwitchGrace: jest.fn(),
        prepareQueueAdvancePlayback: jest.fn(),
        settleSameUploadQueueAdvance: jest.fn(),
        setEmbedVideoId: jest.fn(),
        clearPlayFromGestureRetries: jest.fn(),
        syncEmbedToVideoId: jest.fn(),
        syncEmbedForQueueItem: jest.fn(() => null),
        prefetchQueueItemEmbed: jest.fn(),
        setUpcomingQueue: jest.fn((nextQueue: PlaybackQueueItem[]) => {
          queueRef.current = nextQueue;
        }),
        updateUpcomingQueue: jest.fn(
          (updater: (previous: PlaybackQueueItem[]) => PlaybackQueueItem[]) => {
            queueRef.current = updater(queueRef.current);
          },
        ),
        maybePushCurrentToHistory: jest.fn(),
        prependCurrentToUpcoming: jest.fn(),
        tryAutoStartOnEmptyQueue: () => false,
        extendQueueTail: async () => false,
        playNextRef,
        extendQueueTailRef,
        startPlaybackRef,
        bumpAlbumQueueRebuildNonce,
        refs: {
          awaitingResumeGestureRef,
          pendingPlayFromGestureRef,
          shouldRebuildAlbumQueueRef,
          similarQueueModeRef,
          similarQueueGenerationRef,
          extendQueueWithSimilarReleasesRef,
          similarQueueTailToastShownRef,
          queueManuallyExtendedRef,
          similarQueueSuppressedAfterClearRef,
          releaseRef,
          queueRef,
          playbackHistoryRef,
          isPlayingRef,
          isPausedRef,
          releaseDetailIdRef,
          tracksRef,
          lastSyncedActiveVideoIdRef,
          matchedActiveVideoIdRef,
          activeVideoIdRef,
          embedVideoIdRef,
          activeTrackPositionRef,
          isReleasePreviewRef,
          playbackSkipSurfaceRef,
          embedSessionRef,
        },
      }),
    );

    return { release, result };
  };

  it("when startPlayback rebuilds the album queue, bumps the album queue rebuild nonce", () => {
    const bumpAlbumQueueRebuildNonce = jest.fn();
    const { release, result } = buildHarness(bumpAlbumQueueRebuildNonce);

    result.current.startPlayback({
      release,
      trackPosition: "A1",
    });

    expect(bumpAlbumQueueRebuildNonce).toHaveBeenCalledTimes(1);
  });

  it("when startPlayback keeps a curated queue, does not bump the album queue rebuild nonce", () => {
    const bumpAlbumQueueRebuildNonce = jest.fn();
    const { release, result } = buildHarness(bumpAlbumQueueRebuildNonce);

    result.current.startPlayback({
      release,
      trackPosition: "A1",
      rebuildAlbumQueue: false,
    });

    expect(bumpAlbumQueueRebuildNonce).not.toHaveBeenCalled();
  });
});
