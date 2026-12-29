"use client";

import { type Dispatch, type RefObject, useEffect } from "react";
import { QUEUE_TAIL_EXTEND_THRESHOLD } from "src/hooks/useReleasePlaybackSimilarQueue.hook";
import type { DiscogsRelease, DiscogsTrack, DiscogsVideo } from "src/types";
import type { PlaybackQueueItem } from "src/types/playbackQueue.types";
import {
  buildPlayableAlbumQueue,
  upcomingFromAlbumQueue,
} from "src/utils/playbackQueue";
import type { PlaybackSessionAction } from "src/utils/playbackSessionState";
import { findTrackIndexByPosition } from "src/utils/releasePlayback";
import {
  findPendingPreviewVideo,
  isPlaybackReleaseDetailSynced,
  shouldApplyPendingAlbumQueueRebuild,
  shouldClearTransportForMissingVideo,
  shouldResetActiveTrackIndex,
} from "src/utils/releasePlaybackPendingResolution";
import { clearPersistedReleasePlayback } from "src/utils/releasePlaybackStorage";

interface UseReleasePlaybackPendingResolutionParams {
  abortUnresolvedPlayback: () => void;
  activeTrackIndex: number;
  activeVideoId: string | null;
  embedVideoId: string | null;
  playbackDockTargetVideoId?: string | null;
  awaitingResumeGestureRef: RefObject<boolean>;
  dispatchSession: Dispatch<PlaybackSessionAction>;
  isLoading: boolean;
  isPlaying: boolean;
  isReleasePreview: boolean;
  extendQueueWithSimilarReleases: boolean;
  maybeExtendQueueTail: () => void;
  upcomingQueueLength: number;
  allReleasesLength: number;
  pendingPreviewVideoUri: string | null;
  pendingTrackPosition: string | null;
  previewVideo: DiscogsVideo | null;
  release: DiscogsRelease | null;
  releaseDetailId: number | undefined;
  releaseId: number | null;
  setUpcomingQueue: (nextQueue: PlaybackQueueItem[]) => void;
  shouldRebuildAlbumQueueRef: RefObject<boolean>;
  albumQueueRebuildNonce?: number;
  queueManuallyExtendedRef: RefObject<boolean>;
  tracks: DiscogsTrack[];
  videos: DiscogsVideo[];
  activeTrackHasYoutubeOverride: boolean;
}

export const useReleasePlaybackPendingResolution = ({
  abortUnresolvedPlayback,
  activeTrackIndex,
  activeVideoId,
  embedVideoId,
  playbackDockTargetVideoId = null,
  awaitingResumeGestureRef,
  dispatchSession,
  isLoading,
  isPlaying,
  isReleasePreview,
  extendQueueWithSimilarReleases,
  maybeExtendQueueTail,
  upcomingQueueLength,
  allReleasesLength,
  pendingPreviewVideoUri,
  pendingTrackPosition,
  previewVideo,
  release,
  releaseDetailId,
  releaseId,
  setUpcomingQueue,
  shouldRebuildAlbumQueueRef,
  albumQueueRebuildNonce,
  queueManuallyExtendedRef,
  tracks,
  videos,
  activeTrackHasYoutubeOverride,
}: UseReleasePlaybackPendingResolutionParams): void => {
  useEffect(() => {
    if (!isPlaying || previewVideo !== null) {
      return;
    }

    if (allReleasesLength === 0) {
      return;
    }

    if (upcomingQueueLength > QUEUE_TAIL_EXTEND_THRESHOLD) {
      return;
    }

    maybeExtendQueueTail();

    if (!extendQueueWithSimilarReleases) {
      return;
    }
  }, [
    allReleasesLength,
    extendQueueWithSimilarReleases,
    isPlaying,
    maybeExtendQueueTail,
    previewVideo,
    upcomingQueueLength,
  ]);

  useEffect(() => {
    if (
      !pendingTrackPosition ||
      tracks.length === 0 ||
      !isPlaybackReleaseDetailSynced(releaseId, releaseDetailId)
    ) {
      return;
    }

    const index = findTrackIndexByPosition(tracks, pendingTrackPosition);

    if (index < 0) {
      abortUnresolvedPlayback();
      return;
    }

    dispatchSession({
      type: "RESOLVE_PENDING_TRACK",
      index,
      resumeTransport: !awaitingResumeGestureRef.current,
    });

    awaitingResumeGestureRef.current = false;

    if (
      shouldApplyPendingAlbumQueueRebuild({
        shouldRebuildAlbumQueue: shouldRebuildAlbumQueueRef.current,
        queueManuallyExtended: queueManuallyExtendedRef.current,
      }) &&
      release
    ) {
      const albumQueue = buildPlayableAlbumQueue({
        release,
        tracks,
        videos,
        startPosition: pendingTrackPosition,
      });
      const upcoming = upcomingFromAlbumQueue(albumQueue);

      setUpcomingQueue(upcoming);
      shouldRebuildAlbumQueueRef.current = false;
      maybeExtendQueueTail();
    }
  }, [
    abortUnresolvedPlayback,
    awaitingResumeGestureRef,
    dispatchSession,
    maybeExtendQueueTail,
    pendingTrackPosition,
    queueManuallyExtendedRef,
    release,
    releaseDetailId,
    releaseId,
    setUpcomingQueue,
    shouldRebuildAlbumQueueRef,
    tracks,
    videos,
  ]);

  useEffect(() => {
    const rebuildNonce = albumQueueRebuildNonce ?? 0;

    if (
      pendingTrackPosition ||
      !isPlaying ||
      isReleasePreview ||
      tracks.length === 0 ||
      !isPlaybackReleaseDetailSynced(releaseId, releaseDetailId) ||
      !release ||
      rebuildNonce < 0
    ) {
      return;
    }

    if (
      !shouldApplyPendingAlbumQueueRebuild({
        shouldRebuildAlbumQueue: shouldRebuildAlbumQueueRef.current,
        queueManuallyExtended: queueManuallyExtendedRef.current,
      })
    ) {
      return;
    }

    const activeTrack = tracks[activeTrackIndex];

    if (!activeTrack) {
      return;
    }

    const albumQueue = buildPlayableAlbumQueue({
      release,
      tracks,
      videos,
      startPosition: activeTrack.position,
    });

    setUpcomingQueue(upcomingFromAlbumQueue(albumQueue));
    shouldRebuildAlbumQueueRef.current = false;
    maybeExtendQueueTail();
  }, [
    activeTrackIndex,
    albumQueueRebuildNonce,
    isPlaying,
    isReleasePreview,
    maybeExtendQueueTail,
    pendingTrackPosition,
    queueManuallyExtendedRef,
    release,
    releaseDetailId,
    releaseId,
    setUpcomingQueue,
    shouldRebuildAlbumQueueRef,
    tracks,
    videos,
  ]);

  useEffect(() => {
    if (
      !pendingPreviewVideoUri ||
      videos.length === 0 ||
      !isPlaybackReleaseDetailSynced(releaseId, releaseDetailId)
    ) {
      return;
    }

    const video = findPendingPreviewVideo(videos, pendingPreviewVideoUri);

    if (!video) {
      abortUnresolvedPlayback();
      return;
    }

    dispatchSession({ type: "RESOLVE_PREVIEW_VIDEO", video });
  }, [
    abortUnresolvedPlayback,
    dispatchSession,
    pendingPreviewVideoUri,
    releaseDetailId,
    releaseId,
    videos,
  ]);

  useEffect(() => {
    if (
      !isPlaying ||
      isLoading ||
      pendingTrackPosition ||
      pendingPreviewVideoUri
    ) {
      return;
    }

    const isReleaseDetailSynced = isPlaybackReleaseDetailSynced(
      releaseId,
      releaseDetailId,
    );

    if (
      !shouldClearTransportForMissingVideo({
        tracksLength: tracks.length,
        activeVideoId,
        embedVideoId,
        playbackDockTargetVideoId,
        isReleasePreview,
        isReleaseDetailSynced,
        activeTrackHasYoutubeOverride,
      })
    ) {
      return;
    }

    dispatchSession({ type: "SET_TRANSPORT_OFF" });
    clearPersistedReleasePlayback();
  }, [
    activeTrackHasYoutubeOverride,
    activeVideoId,
    dispatchSession,
    embedVideoId,
    playbackDockTargetVideoId,
    isLoading,
    isPlaying,
    isReleasePreview,
    pendingPreviewVideoUri,
    pendingTrackPosition,
    releaseDetailId,
    releaseId,
    tracks.length,
  ]);

  useEffect(() => {
    if (
      !shouldResetActiveTrackIndex({
        tracksLength: tracks.length,
        activeTrackIndex,
        pendingTrackPosition,
      })
    ) {
      return;
    }

    dispatchSession({ type: "SET_ACTIVE_TRACK_INDEX", index: 0 });
    dispatchSession({ type: "RESUME" });
  }, [activeTrackIndex, dispatchSession, pendingTrackPosition, tracks.length]);
};
