"use client";

import { useEffect } from "react";
import { useAuth } from "src/context/auth.context";
import { useReleasePlaybackState } from "src/context/useReleasePlaybackState.hook";
import {
  resolveListenRecordingPreviewVideo,
  resolveListenRecordingQueueItem,
} from "src/utils/playbackQueue";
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

    const previewVideo = resolveListenRecordingPreviewVideo({
      isReleasePreview,
      activeVideoId,
      activeTrackPosition,
      videos,
    });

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
