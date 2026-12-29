import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Dispatch } from "react";
import { useReleasePlaybackPendingResolution } from "src/hooks/useReleasePlaybackPendingResolution.hook";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { PlaybackSessionAction } from "src/utils/playbackSessionState";
import {
  readPersistedReleasePlayback,
  writePersistedReleasePlayback,
} from "src/utils/releasePlaybackStorage";
import { act, renderHook } from "test-utils";

const RELEASE_ID = 42;

describe("useReleasePlaybackPendingResolution", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  const buildHarness = (
    overrides: Partial<
      Parameters<typeof useReleasePlaybackPendingResolution>[0]
    > = {},
  ) => {
    const dispatchSession = jest.fn() as Dispatch<PlaybackSessionAction>;
    const abortUnresolvedPlayback = jest.fn();
    const setUpcomingQueue = jest.fn();
    const maybeExtendQueueTail = jest.fn();
    const awaitingResumeGestureRef = { current: false };
    const shouldRebuildAlbumQueueRef = { current: false };
    const queueManuallyExtendedRef = { current: false };
    const track = discogsTrackFactory.build({ position: "A1", type_: "track" });

    const defaults: Parameters<typeof useReleasePlaybackPendingResolution>[0] =
      {
        abortUnresolvedPlayback,
        activeTrackIndex: 0,
        activeVideoId: null,
        awaitingResumeGestureRef,
        dispatchSession,
        embedVideoId: null,
        playbackDockTargetVideoId: null,
        isLoading: false,
        isPlaying: true,
        isReleasePreview: false,
        extendQueueWithSimilarReleases: false,
        maybeExtendQueueTail,
        upcomingQueueLength: 0,
        allReleasesLength: 1,
        pendingPreviewVideoUri: null,
        pendingTrackPosition: null,
        previewVideo: null,
        release: releaseFactory.withDisplayDefaults({ id: RELEASE_ID }),
        releaseDetailId: RELEASE_ID,
        releaseId: RELEASE_ID,
        setUpcomingQueue,
        shouldRebuildAlbumQueueRef,
        queueManuallyExtendedRef,
        tracks: [track],
        videos: [],
        activeTrackHasYoutubeOverride: false,
      };

    const params = { ...defaults, ...overrides };

    renderHook(() => useReleasePlaybackPendingResolution(params));

    return {
      abortUnresolvedPlayback,
      awaitingResumeGestureRef,
      dispatchSession,
      maybeExtendQueueTail,
      params,
      queueManuallyExtendedRef,
      setUpcomingQueue,
      shouldRebuildAlbumQueueRef,
    };
  };

  it("extends the queue tail while album playback is active", () => {
    const { maybeExtendQueueTail } = buildHarness({
      isPlaying: true,
      previewVideo: null,
    });

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(1);
  });

  it("retries tail extension when the upcoming queue length changes", () => {
    const maybeExtendQueueTail = jest.fn();
    const { rerender } = renderHook(
      ({ upcomingQueueLength }: { upcomingQueueLength: number }) =>
        useReleasePlaybackPendingResolution({
          abortUnresolvedPlayback: jest.fn(),
          activeTrackIndex: 0,
          activeVideoId: null,
          awaitingResumeGestureRef: { current: false },
          dispatchSession: jest.fn() as Dispatch<PlaybackSessionAction>,
          embedVideoId: null,
          isLoading: false,
          isPlaying: true,
          isReleasePreview: false,
          extendQueueWithSimilarReleases: false,
          maybeExtendQueueTail,
          upcomingQueueLength,
          allReleasesLength: 1,
          pendingPreviewVideoUri: null,
          pendingTrackPosition: null,
          previewVideo: null,
          release: releaseFactory.withDisplayDefaults({ id: RELEASE_ID }),
          releaseDetailId: RELEASE_ID,
          releaseId: RELEASE_ID,
          setUpcomingQueue: jest.fn(),
          shouldRebuildAlbumQueueRef: { current: false },
          queueManuallyExtendedRef: { current: false },
          tracks: [
            discogsTrackFactory.build({ position: "A1", type_: "track" }),
          ],
          videos: [],
          activeTrackHasYoutubeOverride: false,
        }),
      { initialProps: { upcomingQueueLength: 0 } },
    );

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(1);

    rerender({ upcomingQueueLength: 1 });

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(2);
  });

  it("retries tail extension when the collection finishes loading", () => {
    const maybeExtendQueueTail = jest.fn();
    const { rerender } = renderHook(
      ({ allReleasesLength }: { allReleasesLength: number }) =>
        useReleasePlaybackPendingResolution({
          abortUnresolvedPlayback: jest.fn(),
          activeTrackIndex: 0,
          activeVideoId: null,
          awaitingResumeGestureRef: { current: false },
          dispatchSession: jest.fn() as Dispatch<PlaybackSessionAction>,
          embedVideoId: null,
          isLoading: false,
          isPlaying: true,
          isReleasePreview: false,
          extendQueueWithSimilarReleases: false,
          maybeExtendQueueTail,
          upcomingQueueLength: 0,
          allReleasesLength,
          pendingPreviewVideoUri: null,
          pendingTrackPosition: null,
          previewVideo: null,
          release: releaseFactory.withDisplayDefaults({ id: RELEASE_ID }),
          releaseDetailId: RELEASE_ID,
          releaseId: RELEASE_ID,
          setUpcomingQueue: jest.fn(),
          shouldRebuildAlbumQueueRef: { current: false },
          queueManuallyExtendedRef: { current: false },
          tracks: [
            discogsTrackFactory.build({ position: "A1", type_: "track" }),
          ],
          videos: [],
          activeTrackHasYoutubeOverride: false,
        }),
      { initialProps: { allReleasesLength: 0 } },
    );

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(0);

    rerender({ allReleasesLength: 120 });

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(1);
  });

  it("retries tail extension when extend queue with similar releases becomes enabled", () => {
    const maybeExtendQueueTail = jest.fn();
    const { rerender } = renderHook(
      ({
        extendQueueWithSimilarReleases,
      }: {
        extendQueueWithSimilarReleases: boolean;
      }) =>
        useReleasePlaybackPendingResolution({
          abortUnresolvedPlayback: jest.fn(),
          activeTrackIndex: 0,
          activeVideoId: null,
          awaitingResumeGestureRef: { current: false },
          dispatchSession: jest.fn() as Dispatch<PlaybackSessionAction>,
          embedVideoId: null,
          isLoading: false,
          isPlaying: true,
          isReleasePreview: false,
          extendQueueWithSimilarReleases,
          maybeExtendQueueTail,
          upcomingQueueLength: 0,
          allReleasesLength: 1,
          pendingPreviewVideoUri: null,
          pendingTrackPosition: null,
          previewVideo: null,
          release: releaseFactory.withDisplayDefaults({ id: RELEASE_ID }),
          releaseDetailId: RELEASE_ID,
          releaseId: RELEASE_ID,
          setUpcomingQueue: jest.fn(),
          shouldRebuildAlbumQueueRef: { current: false },
          queueManuallyExtendedRef: { current: false },
          tracks: [
            discogsTrackFactory.build({ position: "A1", type_: "track" }),
          ],
          videos: [],
          activeTrackHasYoutubeOverride: false,
        }),
      { initialProps: { extendQueueWithSimilarReleases: false } },
    );

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(1);

    rerender({ extendQueueWithSimilarReleases: true });

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(2);
  });

  it("does not invoke maybeExtendQueueTail again when extend queue with similar releases stays disabled on rerender", () => {
    const maybeExtendQueueTail = jest.fn();
    const { rerender } = renderHook(
      ({
        extendQueueWithSimilarReleases,
      }: {
        extendQueueWithSimilarReleases: boolean;
      }) =>
        useReleasePlaybackPendingResolution({
          abortUnresolvedPlayback: jest.fn(),
          activeTrackIndex: 0,
          activeVideoId: null,
          awaitingResumeGestureRef: { current: false },
          dispatchSession: jest.fn() as Dispatch<PlaybackSessionAction>,
          embedVideoId: null,
          isLoading: false,
          isPlaying: true,
          isReleasePreview: false,
          extendQueueWithSimilarReleases,
          maybeExtendQueueTail,
          upcomingQueueLength: 0,
          allReleasesLength: 1,
          pendingPreviewVideoUri: null,
          pendingTrackPosition: null,
          previewVideo: null,
          release: releaseFactory.withDisplayDefaults({ id: RELEASE_ID }),
          releaseDetailId: RELEASE_ID,
          releaseId: RELEASE_ID,
          setUpcomingQueue: jest.fn(),
          shouldRebuildAlbumQueueRef: { current: false },
          queueManuallyExtendedRef: { current: false },
          tracks: [
            discogsTrackFactory.build({ position: "A1", type_: "track" }),
          ],
          videos: [],
          activeTrackHasYoutubeOverride: false,
        }),
      { initialProps: { extendQueueWithSimilarReleases: false } },
    );

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(1);

    rerender({ extendQueueWithSimilarReleases: false });

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(1);
  });

  it("does not invoke maybeExtendQueueTail again when extend queue with similar releases stays enabled on rerender", () => {
    const maybeExtendQueueTail = jest.fn();
    const { rerender } = renderHook(
      ({
        extendQueueWithSimilarReleases,
      }: {
        extendQueueWithSimilarReleases: boolean;
      }) =>
        useReleasePlaybackPendingResolution({
          abortUnresolvedPlayback: jest.fn(),
          activeTrackIndex: 0,
          activeVideoId: null,
          awaitingResumeGestureRef: { current: false },
          dispatchSession: jest.fn() as Dispatch<PlaybackSessionAction>,
          embedVideoId: null,
          isLoading: false,
          isPlaying: true,
          isReleasePreview: false,
          extendQueueWithSimilarReleases,
          maybeExtendQueueTail,
          upcomingQueueLength: 0,
          allReleasesLength: 1,
          pendingPreviewVideoUri: null,
          pendingTrackPosition: null,
          previewVideo: null,
          release: releaseFactory.withDisplayDefaults({ id: RELEASE_ID }),
          releaseDetailId: RELEASE_ID,
          releaseId: RELEASE_ID,
          setUpcomingQueue: jest.fn(),
          shouldRebuildAlbumQueueRef: { current: false },
          queueManuallyExtendedRef: { current: false },
          tracks: [
            discogsTrackFactory.build({ position: "A1", type_: "track" }),
          ],
          videos: [],
          activeTrackHasYoutubeOverride: false,
        }),
      { initialProps: { extendQueueWithSimilarReleases: true } },
    );

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(1);

    rerender({ extendQueueWithSimilarReleases: true });

    expect(maybeExtendQueueTail).toHaveBeenCalledTimes(1);
  });

  it("resolves a pending track position once release detail is synced", () => {
    const { dispatchSession, awaitingResumeGestureRef } = buildHarness({
      pendingTrackPosition: "A1",
    });

    expect(dispatchSession).toHaveBeenCalledWith({
      type: "RESOLVE_PENDING_TRACK",
      index: 0,
      resumeTransport: true,
    });
    expect(awaitingResumeGestureRef.current).toBe(false);
  });

  it("extends the queue tail after rebuilding an empty album queue", () => {
    const maybeExtendQueueTail = jest.fn();
    const setUpcomingQueue = jest.fn();
    const shouldRebuildAlbumQueueRef = { current: true };
    const track = discogsTrackFactory.build({ position: "A1", type_: "track" });
    const release = releaseFactory.withDisplayDefaults({ id: RELEASE_ID });

    renderHook(() =>
      useReleasePlaybackPendingResolution({
        abortUnresolvedPlayback: jest.fn(),
        activeTrackIndex: 0,
        activeVideoId: null,
        awaitingResumeGestureRef: { current: false },
        dispatchSession: jest.fn() as Dispatch<PlaybackSessionAction>,
        embedVideoId: null,
        isLoading: false,
        isPlaying: true,
        isReleasePreview: false,
        extendQueueWithSimilarReleases: false,
        maybeExtendQueueTail,
        upcomingQueueLength: 0,
        allReleasesLength: 1,
        pendingPreviewVideoUri: null,
        pendingTrackPosition: "A1",
        previewVideo: null,
        release,
        releaseDetailId: RELEASE_ID,
        releaseId: RELEASE_ID,
        setUpcomingQueue,
        shouldRebuildAlbumQueueRef,
        queueManuallyExtendedRef: { current: false },
        tracks: [track],
        videos: [],
        activeTrackHasYoutubeOverride: false,
      }),
    );

    expect(setUpcomingQueue).toHaveBeenCalled();
    expect(maybeExtendQueueTail).toHaveBeenCalled();
  });

  it("when the track already resolved and album rebuild is armed, rebuilds upcoming from the current track", () => {
    const maybeExtendQueueTail = jest.fn();
    const setUpcomingQueue = jest.fn();
    const shouldRebuildAlbumQueueRef = { current: true };
    const firstTrack = discogsTrackFactory.build({
      position: "A1",
      title: "First",
      type_: "track",
    });
    const secondTrack = discogsTrackFactory.build({
      position: "B1",
      title: "Second",
      type_: "track",
    });
    const release = releaseFactory.withDisplayDefaults({ id: RELEASE_ID });

    renderHook(() =>
      useReleasePlaybackPendingResolution({
        abortUnresolvedPlayback: jest.fn(),
        activeTrackIndex: 0,
        activeVideoId: null,
        awaitingResumeGestureRef: { current: false },
        dispatchSession: jest.fn() as Dispatch<PlaybackSessionAction>,
        embedVideoId: null,
        isLoading: false,
        isPlaying: true,
        isReleasePreview: false,
        extendQueueWithSimilarReleases: false,
        maybeExtendQueueTail,
        upcomingQueueLength: 0,
        allReleasesLength: 1,
        pendingPreviewVideoUri: null,
        pendingTrackPosition: null,
        previewVideo: null,
        release,
        releaseDetailId: RELEASE_ID,
        releaseId: RELEASE_ID,
        setUpcomingQueue,
        shouldRebuildAlbumQueueRef,
        queueManuallyExtendedRef: { current: false },
        tracks: [firstTrack, secondTrack],
        videos: [
          discogsVideoFactory.youtube({ title: "First" }),
          discogsVideoFactory.youtube({ title: "Second" }),
        ],
        activeTrackHasYoutubeOverride: false,
      }),
    );

    expect(setUpcomingQueue).toHaveBeenCalledWith([
      expect.objectContaining({ trackPosition: "B1" }),
    ]);
    expect(shouldRebuildAlbumQueueRef.current).toBe(false);
    expect(maybeExtendQueueTail).toHaveBeenCalled();
  });

  it("when albumQueueRebuildNonce changes after the track resolved, rebuilds upcoming from the current track", () => {
    const maybeExtendQueueTail = jest.fn();
    const setUpcomingQueue = jest.fn();
    const shouldRebuildAlbumQueueRef = { current: false };
    const firstTrack = discogsTrackFactory.build({
      position: "A1",
      title: "First",
      type_: "track",
    });
    const secondTrack = discogsTrackFactory.build({
      position: "B1",
      title: "Second",
      type_: "track",
    });
    const release = releaseFactory.withDisplayDefaults({ id: RELEASE_ID });
    const params = {
      abortUnresolvedPlayback: jest.fn(),
      activeTrackIndex: 0,
      activeVideoId: null,
      awaitingResumeGestureRef: { current: false },
      dispatchSession: jest.fn() as Dispatch<PlaybackSessionAction>,
      embedVideoId: null,
      isLoading: false,
      isPlaying: true,
      isReleasePreview: false,
      extendQueueWithSimilarReleases: false,
      maybeExtendQueueTail,
      upcomingQueueLength: 0,
      allReleasesLength: 1,
      pendingPreviewVideoUri: null,
      pendingTrackPosition: null,
      previewVideo: null,
      release,
      releaseDetailId: RELEASE_ID,
      releaseId: RELEASE_ID,
      setUpcomingQueue,
      shouldRebuildAlbumQueueRef,
      queueManuallyExtendedRef: { current: false },
      tracks: [firstTrack, secondTrack],
      videos: [
        discogsVideoFactory.youtube({ title: "First" }),
        discogsVideoFactory.youtube({ title: "Second" }),
      ],
      activeTrackHasYoutubeOverride: false,
    };

    const { rerender } = renderHook(
      ({ albumQueueRebuildNonce }: { albumQueueRebuildNonce: number }) =>
        useReleasePlaybackPendingResolution({
          ...params,
          albumQueueRebuildNonce,
        }),
      { initialProps: { albumQueueRebuildNonce: 0 } },
    );

    expect(setUpcomingQueue).not.toHaveBeenCalled();

    shouldRebuildAlbumQueueRef.current = true;

    act(() => {
      rerender({ albumQueueRebuildNonce: 1 });
    });

    expect(setUpcomingQueue).toHaveBeenCalledWith([
      expect.objectContaining({ trackPosition: "B1" }),
    ]);
    expect(shouldRebuildAlbumQueueRef.current).toBe(false);
    expect(maybeExtendQueueTail).toHaveBeenCalled();
  });

  it("when the listener curated the queue, pending resolve does not replace upcoming with the album tail", () => {
    const maybeExtendQueueTail = jest.fn();
    const setUpcomingQueue = jest.fn();
    const shouldRebuildAlbumQueueRef = { current: true };
    const queueManuallyExtendedRef = { current: true };
    const track = discogsTrackFactory.build({ position: "A1", type_: "track" });
    const release = releaseFactory.withDisplayDefaults({ id: RELEASE_ID });

    renderHook(() =>
      useReleasePlaybackPendingResolution({
        abortUnresolvedPlayback: jest.fn(),
        activeTrackIndex: 0,
        activeVideoId: null,
        awaitingResumeGestureRef: { current: false },
        dispatchSession: jest.fn() as Dispatch<PlaybackSessionAction>,
        embedVideoId: null,
        isLoading: false,
        isPlaying: true,
        isReleasePreview: false,
        extendQueueWithSimilarReleases: false,
        maybeExtendQueueTail,
        upcomingQueueLength: 2,
        allReleasesLength: 1,
        pendingPreviewVideoUri: null,
        pendingTrackPosition: "A1",
        previewVideo: null,
        release,
        releaseDetailId: RELEASE_ID,
        releaseId: RELEASE_ID,
        setUpcomingQueue,
        shouldRebuildAlbumQueueRef,
        queueManuallyExtendedRef,
        tracks: [track],
        videos: [],
        activeTrackHasYoutubeOverride: false,
      }),
    );

    expect(setUpcomingQueue).not.toHaveBeenCalled();
    expect(shouldRebuildAlbumQueueRef.current).toBe(true);
  });

  it("aborts playback when the pending track position is missing from the tracklist", () => {
    const { abortUnresolvedPlayback, dispatchSession } = buildHarness({
      pendingTrackPosition: "Z9",
    });

    expect(abortUnresolvedPlayback).toHaveBeenCalledTimes(1);
    expect(dispatchSession).not.toHaveBeenCalled();
  });

  it("resolves a pending preview video uri", () => {
    const video = discogsVideoFactory.build({
      uri: "https://youtube.com/watch?v=preview123",
    });

    const { dispatchSession } = buildHarness({
      pendingPreviewVideoUri: video.uri,
      videos: [video],
    });

    expect(dispatchSession).toHaveBeenCalledWith({
      type: "RESOLVE_PREVIEW_VIDEO",
      video,
    });
  });

  it("aborts when the pending preview uri does not match release videos", () => {
    const otherVideo = discogsVideoFactory.build({
      uri: "https://youtube.com/watch?v=other",
    });

    const { abortUnresolvedPlayback } = buildHarness({
      pendingPreviewVideoUri: "https://youtube.com/watch?v=missing",
      videos: [otherVideo],
    });

    expect(abortUnresolvedPlayback).toHaveBeenCalledTimes(1);
  });

  it("does not clear transport while the active track has a pending or resolved user YouTube override", () => {
    const { dispatchSession } = buildHarness({
      isPlaying: true,
      isLoading: false,
      pendingTrackPosition: null,
      pendingPreviewVideoUri: null,
      activeVideoId: null,
      embedVideoId: null,
      activeTrackHasYoutubeOverride: true,
    });

    expect(dispatchSession).not.toHaveBeenCalledWith({
      type: "SET_TRANSPORT_OFF",
    });
  });

  it("clears transport once override resolution confirms there is no youtube id for the active track", () => {
    writePersistedReleasePlayback({
      instanceId: "1",
      trackPosition: "A1",
    });

    const dispatchSession = jest.fn() as Dispatch<PlaybackSessionAction>;
    const track = discogsTrackFactory.build({ position: "A1", type_: "track" });
    const release = releaseFactory.withDisplayDefaults({ id: RELEASE_ID });

    const { rerender } = renderHook(
      ({
        activeTrackHasYoutubeOverride,
      }: {
        activeTrackHasYoutubeOverride: boolean;
      }) =>
        useReleasePlaybackPendingResolution({
          abortUnresolvedPlayback: jest.fn(),
          activeTrackIndex: 0,
          activeVideoId: null,
          awaitingResumeGestureRef: { current: false },
          dispatchSession,
          embedVideoId: null,
          isLoading: false,
          isPlaying: true,
          isReleasePreview: false,
          extendQueueWithSimilarReleases: false,
          maybeExtendQueueTail: jest.fn(),
          upcomingQueueLength: 0,
          allReleasesLength: 1,
          pendingPreviewVideoUri: null,
          pendingTrackPosition: null,
          previewVideo: null,
          release,
          releaseDetailId: RELEASE_ID,
          releaseId: RELEASE_ID,
          setUpcomingQueue: jest.fn(),
          shouldRebuildAlbumQueueRef: { current: false },
          queueManuallyExtendedRef: { current: false },
          tracks: [track],
          videos: [],
          activeTrackHasYoutubeOverride,
        }),
      { initialProps: { activeTrackHasYoutubeOverride: true } },
    );

    expect(dispatchSession).not.toHaveBeenCalledWith({
      type: "SET_TRANSPORT_OFF",
    });

    rerender({ activeTrackHasYoutubeOverride: false });

    expect(dispatchSession).toHaveBeenCalledWith({ type: "SET_TRANSPORT_OFF" });
    expect(readPersistedReleasePlayback()).toBeNull();
  });

  it("clears transport and persisted session when album playback has no youtube match", () => {
    writePersistedReleasePlayback({
      instanceId: "1",
      trackPosition: "A1",
    });

    const { dispatchSession } = buildHarness({
      isPlaying: true,
      isLoading: false,
      pendingTrackPosition: null,
      pendingPreviewVideoUri: null,
      activeVideoId: null,
      embedVideoId: null,
    });

    expect(dispatchSession).toHaveBeenCalledWith({ type: "SET_TRANSPORT_OFF" });
    expect(readPersistedReleasePlayback()).toBeNull();
  });

  it("resets an out-of-range active track index when nothing is pending", () => {
    const { dispatchSession } = buildHarness({
      activeTrackIndex: 5,
      pendingTrackPosition: null,
      tracks: discogsTrackFactory.buildList(2, { type_: "track" }),
    });

    expect(dispatchSession).toHaveBeenCalledWith({
      type: "SET_ACTIVE_TRACK_INDEX",
      index: 0,
    });
    expect(dispatchSession).toHaveBeenCalledWith({ type: "RESUME" });
  });
});
