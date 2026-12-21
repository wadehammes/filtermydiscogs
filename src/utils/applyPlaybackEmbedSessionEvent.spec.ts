import { describe, expect, it } from "@jest/globals";
import { applyPlaybackEmbedSessionEvent } from "src/utils/applyPlaybackEmbedSessionEvent";
import { initialPlaybackEmbedSessionState } from "src/utils/playbackEmbedSession";

describe("applyPlaybackEmbedSessionEvent", () => {
  it("reduces embed session state and syncs legacy refs", () => {
    const sessionRef = { current: initialPlaybackEmbedSessionState };
    const isPlaybackVideoUiLoading = { current: false };
    const playbackVideoUiLoadingEmbedLoadStartedAtMs = { current: null };
    const playbackVideoUiLoadingCycleStartedAtMs = { current: null };
    const playbackVideoUiLoadingTargetVideoId = { current: null };
    const playbackEmbedLoadStartedAtMs = { current: null };

    applyPlaybackEmbedSessionEvent(
      sessionRef,
      { type: "embed/ui-loading/began", nowMs: 500 },
      {
        isPlaybackVideoUiLoading,
        playbackVideoUiLoadingEmbedLoadStartedAtMs,
        playbackVideoUiLoadingCycleStartedAtMs,
        playbackVideoUiLoadingTargetVideoId,
        playbackEmbedLoadStartedAtMs,
      },
    );

    expect(sessionRef.current.videoUiLoading).toBe(true);
    expect(isPlaybackVideoUiLoading.current).toBe(true);
    expect(playbackVideoUiLoadingCycleStartedAtMs.current).toBe(500);
  });
});
