import { describe, expect, it } from "@jest/globals";
import { initialPlaybackEmbedSessionState } from "src/utils/playbackEmbedSession";
import { syncPlaybackEmbedSessionRefs } from "src/utils/syncPlaybackEmbedSessionRefs";

describe("syncPlaybackEmbedSessionRefs", () => {
  it("mirrors embed session fields onto legacy playback refs", () => {
    const isPlaybackVideoUiLoading = { current: false };
    const playbackVideoUiLoadingEmbedLoadStartedAtMs = { current: null };
    const playbackVideoUiLoadingCycleStartedAtMs = { current: null };
    const playbackVideoUiLoadingTargetVideoId = { current: null };
    const playbackEmbedLoadStartedAtMs = { current: null };

    syncPlaybackEmbedSessionRefs(
      {
        ...initialPlaybackEmbedSessionState,
        embedConfirmed: true,
        videoUiLoading: true,
        imperativeLoadStartedAtMs: 100,
        videoUiLoadingCycleStartedAtMs: 200,
        loadingTargetVideoId: "video-1",
        loadStartedAtMs: 300,
      },
      {
        isPlaybackVideoUiLoading,
        playbackVideoUiLoadingEmbedLoadStartedAtMs,
        playbackVideoUiLoadingCycleStartedAtMs,
        playbackVideoUiLoadingTargetVideoId,
        playbackEmbedLoadStartedAtMs,
      },
    );

    expect(isPlaybackVideoUiLoading.current).toBe(true);
    expect(playbackVideoUiLoadingEmbedLoadStartedAtMs.current).toBe(100);
    expect(playbackVideoUiLoadingCycleStartedAtMs.current).toBe(200);
    expect(playbackVideoUiLoadingTargetVideoId.current).toBe("video-1");
    expect(playbackEmbedLoadStartedAtMs.current).toBe(300);
  });

  it("does not mirror embedConfirmed onto a legacy confirmed ref", () => {
    const targets = {
      isPlaybackVideoUiLoading: { current: false },
      playbackVideoUiLoadingEmbedLoadStartedAtMs: {
        current: null as number | null,
      },
      playbackVideoUiLoadingCycleStartedAtMs: {
        current: null as number | null,
      },
      playbackVideoUiLoadingTargetVideoId: { current: null as string | null },
      playbackEmbedLoadStartedAtMs: { current: null as number | null },
    };

    syncPlaybackEmbedSessionRefs(
      {
        ...initialPlaybackEmbedSessionState,
        embedConfirmed: true,
        videoUiLoading: true,
      },
      targets,
    );

    expect(targets).toEqual({
      isPlaybackVideoUiLoading: { current: true },
      playbackVideoUiLoadingEmbedLoadStartedAtMs: { current: null },
      playbackVideoUiLoadingCycleStartedAtMs: { current: null },
      playbackVideoUiLoadingTargetVideoId: { current: null },
      playbackEmbedLoadStartedAtMs: { current: null },
    });
  });
});
