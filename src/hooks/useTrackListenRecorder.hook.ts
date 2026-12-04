"use client";

import { useEffect } from "react";
import { useAuth } from "src/context/auth.context";
import { useReleasePlaybackState } from "src/context/useReleasePlaybackState.hook";
import { resolveListenRecordingQueueItem } from "src/utils/playbackQueue";
import {
  PREVIEW_TRACK_POSITION_PREFIX,
  parseYoutubeVideoId,
} from "src/utils/releasePlayback";
import {
  resetUserTrackRecordingSession,
  setActiveListenQueueItem,
  tickTrackListenMs,
} from "src/utils/userTrackRecording";

export const useTrackListenRecorder = (): void => {
  const {
    state: { isAuthenticated },
  } = useAuth();
  const {
    release,
    activeTrack,
    activeTrackPosition,
    activeVideoId,
    isPlaying,
    isPaused,
    isReleasePreview,
    videos,
  } = useReleasePlaybackState();

  useEffect(() => {
    if (!isAuthenticated) {
      setActiveListenQueueItem(null);
      resetUserTrackRecordingSession();
      return;
    }

    if (!(release && isPlaying) || isPaused) {
      setActiveListenQueueItem(null);
      return;
    }

    const previewVideo = (() => {
      if (isReleasePreview) {
        if (!activeVideoId) {
          return null;
        }

        return (
          videos.find(
            (video) => parseYoutubeVideoId(video.uri) === activeVideoId,
          ) ?? null
        );
      }

      if (!activeTrackPosition?.startsWith(PREVIEW_TRACK_POSITION_PREFIX)) {
        return null;
      }

      return (
        videos.find((video) => activeTrackPosition.endsWith(video.uri)) ?? null
      );
    })();

    const item = resolveListenRecordingQueueItem({
      isReleasePreview,
      activeTrackPosition,
      release,
      previewVideo,
      activeTrack,
    });

    setActiveListenQueueItem(item);

    if (!item) {
      return;
    }

    const intervalId = window.setInterval(() => {
      tickTrackListenMs(item, 1000);
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [
    activeTrack,
    activeTrackPosition,
    activeVideoId,
    isAuthenticated,
    isPaused,
    isPlaying,
    isReleasePreview,
    release,
    videos,
  ]);
};
