import type { PlaybackEmbedSessionState } from "src/utils/playbackEmbedSession";

export type PlaybackEmbedSessionRefTarget = {
  isPlaybackVideoUiLoading: { current: boolean };
  playbackVideoUiLoadingEmbedLoadStartedAtMs: { current: number | null };
  playbackVideoUiLoadingCycleStartedAtMs: { current: number | null };
  playbackVideoUiLoadingTargetVideoId: { current: string | null };
  playbackEmbedLoadStartedAtMs: { current: number | null };
};

export const syncPlaybackEmbedSessionRefs = (
  session: PlaybackEmbedSessionState,
  targets: PlaybackEmbedSessionRefTarget,
): void => {
  targets.isPlaybackVideoUiLoading.current = session.videoUiLoading;
  targets.playbackVideoUiLoadingEmbedLoadStartedAtMs.current =
    session.imperativeLoadStartedAtMs;
  targets.playbackVideoUiLoadingCycleStartedAtMs.current =
    session.videoUiLoadingCycleStartedAtMs;
  targets.playbackVideoUiLoadingTargetVideoId.current =
    session.loadingTargetVideoId;
  targets.playbackEmbedLoadStartedAtMs.current = session.loadStartedAtMs;
};
