import { afterEach, describe, expect, it } from "@jest/globals";
import {
  resolvePlaybackDockEmbedProgressResetKey,
  useReleasePlaybackDockEmbedProgress,
  useReleasePlaybackDockTransport,
} from "src/hooks/useReleasePlaybackDockControls.hook";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  registerPlaybackDockVolumeRestore,
  restorePlaybackDockVolumeAfterTrackLoad,
} from "src/utils/playbackDockVolumeReapply";
import {
  DEFAULT_PLAYBACK_DOCK_VOLUME,
  writePlaybackDockVolume,
} from "src/utils/playbackDockVolumeStorage";
import {
  muteYoutubeEmbed,
  requestYoutubeEmbedPlaybackSync,
  seekYoutubeEmbed,
  setYoutubeEmbedVolume,
  unmuteYoutubeEmbed,
} from "src/utils/postYoutubePlayerCommand";
import { act, renderHook } from "test-utils";

jest.mock("src/utils/postYoutubePlayerCommand");

const mockSetYoutubeEmbedVolume = setYoutubeEmbedVolume as jest.Mock<
  typeof setYoutubeEmbedVolume
>;
const mockUnmuteYoutubeEmbed = unmuteYoutubeEmbed as jest.Mock<
  typeof unmuteYoutubeEmbed
>;
const mockMuteYoutubeEmbed = muteYoutubeEmbed as jest.Mock<
  typeof muteYoutubeEmbed
>;
const mockSeekYoutubeEmbed = seekYoutubeEmbed as jest.Mock<
  typeof seekYoutubeEmbed
>;
const mockRequestYoutubeEmbedPlaybackSync =
  requestYoutubeEmbedPlaybackSync as jest.Mock<
    typeof requestYoutubeEmbedPlaybackSync
  >;

describe("useReleasePlaybackDockControls", () => {
  afterEach(() => {
    registerPlaybackDockVolumeRestore(() => {});
    localStorage.clear();
  });

  it("when preview video has a YouTube id, reset key uses preview:youtubeId", () => {
    const release = releaseFactory.build();

    expect(
      resolvePlaybackDockEmbedProgressResetKey({
        release,
        previewVideo: discogsVideoFactory.youtube({
          uri: "https://www.youtube.com/watch?v=abc12345678",
        }),
        playbackVideoId: "def98765432",
      }),
    ).toBe("preview:abc12345678");
  });

  it("when release is missing, reset key is null", () => {
    expect(
      resolvePlaybackDockEmbedProgressResetKey({
        release: null,
        previewVideo: null,
        playbackVideoId: "def98765432",
      }),
    ).toBeNull();
  });

  it("when playback video id is missing, reset key falls back to instance id", () => {
    const release = releaseFactory.build({ instance_id: "inst-fallback" });

    expect(
      resolvePlaybackDockEmbedProgressResetKey({
        release,
        previewVideo: null,
        playbackVideoId: null,
      }),
    ).toBe("inst-fallback");
  });

  it("when playing an album track, reset key uses playback video id when present", () => {
    const release = releaseFactory.build({ instance_id: "inst-1" });

    expect(
      resolvePlaybackDockEmbedProgressResetKey({
        release,
        previewVideo: null,
        playbackVideoId: "def98765432",
      }),
    ).toBe("def98765432");
  });

  it("re-exports embed progress reset and guard release from the dock embed hook", () => {
    const { result } = renderHook(() => useReleasePlaybackDockEmbedProgress());

    expect(result.current.resetEmbedProgress).toEqual(expect.any(Function));
    expect(result.current.releaseStaleEmbedProgressGuard).toEqual(
      expect.any(Function),
    );

    act(() => {
      result.current.resetEmbedProgress();
    });

    expect(result.current.embedProgress).toEqual({
      currentTime: 0,
      duration: null,
    });
  });

  it("when playback starts, the registered restore posts the stored dock volume", () => {
    writePlaybackDockVolume(35);
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;
    const playbackIframeRef = { current: iframe };
    const lastInfoDeliveryCurrentTimeRef = { current: null as number | null };

    renderHook(() =>
      useReleasePlaybackDockTransport({
        playbackIframeRef,
        lastInfoDeliveryCurrentTimeRef,
        registerPlaybackIframeBase: () => undefined,
        embedProgress: null,
        applyLocalSeekSeconds: () => undefined,
        isPlaybackReady: true,
      }),
    );

    act(() => {
      restorePlaybackDockVolumeAfterTrackLoad();
    });

    expect(mockSetYoutubeEmbedVolume.mock.invocationCallOrder[0]).toBeLessThan(
      mockUnmuteYoutubeEmbed.mock.invocationCallOrder[0] ?? 0,
    );
    expect(mockSetYoutubeEmbedVolume).toHaveBeenCalledWith({
      iframe,
      volume: 35,
    });
    expect(mockMuteYoutubeEmbed).not.toHaveBeenCalled();
  });

  it("when the dock is muted, playback starts muted", () => {
    writePlaybackDockVolume(0);
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;

    renderHook(() =>
      useReleasePlaybackDockTransport({
        playbackIframeRef: { current: iframe },
        lastInfoDeliveryCurrentTimeRef: { current: null },
        registerPlaybackIframeBase: () => undefined,
        embedProgress: null,
        applyLocalSeekSeconds: () => undefined,
        isPlaybackReady: true,
      }),
    );

    act(() => {
      restorePlaybackDockVolumeAfterTrackLoad();
    });

    expect(mockMuteYoutubeEmbed).toHaveBeenCalledWith(iframe);
    expect(mockSetYoutubeEmbedVolume).not.toHaveBeenCalled();
    expect(mockUnmuteYoutubeEmbed).not.toHaveBeenCalled();
  });

  it("when seekPlayback runs with a duration cap, clamps seek seconds on the iframe", () => {
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;
    const playbackIframeRef = { current: iframe };
    const applyLocalSeekSeconds = jest.fn();
    const lastInfoDeliveryCurrentTimeRef = { current: 0 as number | null };

    const { result } = renderHook(() =>
      useReleasePlaybackDockTransport({
        playbackIframeRef,
        lastInfoDeliveryCurrentTimeRef,
        registerPlaybackIframeBase: () => undefined,
        embedProgress: { currentTime: 0, duration: 120 },
        applyLocalSeekSeconds,
        isPlaybackReady: true,
      }),
    );

    act(() => {
      result.current.seekPlayback(500);
    });

    expect(mockSeekYoutubeEmbed).toHaveBeenCalledWith({
      iframe,
      seconds: 120,
    });
    expect(applyLocalSeekSeconds).toHaveBeenCalledWith(120);
    expect(lastInfoDeliveryCurrentTimeRef.current).toBe(120);
    expect(mockRequestYoutubeEmbedPlaybackSync).toHaveBeenCalledWith(iframe);
  });

  it("when setPlaybackVolume is called, persists volume and unmutes the embed", () => {
    writePlaybackDockVolume(10);
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;

    const { result } = renderHook(() =>
      useReleasePlaybackDockTransport({
        playbackIframeRef: { current: iframe },
        lastInfoDeliveryCurrentTimeRef: { current: null },
        registerPlaybackIframeBase: () => undefined,
        embedProgress: null,
        applyLocalSeekSeconds: () => undefined,
        isPlaybackReady: true,
      }),
    );

    act(() => {
      result.current.setPlaybackVolume(55);
    });

    expect(result.current.playbackDockMuted).toBe(false);
    expect(mockSetYoutubeEmbedVolume).toHaveBeenCalledWith({
      iframe,
      volume: 55,
    });
    expect(mockUnmuteYoutubeEmbed).toHaveBeenCalledWith(iframe);
  });

  it("when unmuting from zero volume, restores the default dock volume", () => {
    writePlaybackDockVolume(0);
    const iframe = {
      contentWindow: { postMessage: jest.fn() },
    } as unknown as HTMLIFrameElement;

    const { result } = renderHook(() =>
      useReleasePlaybackDockTransport({
        playbackIframeRef: { current: iframe },
        lastInfoDeliveryCurrentTimeRef: { current: null },
        registerPlaybackIframeBase: () => undefined,
        embedProgress: null,
        applyLocalSeekSeconds: () => undefined,
        isPlaybackReady: true,
      }),
    );

    expect(result.current.playbackDockMuted).toBe(true);

    act(() => {
      result.current.togglePlaybackMute();
    });

    expect(result.current.playbackDockMuted).toBe(false);
    expect(mockSetYoutubeEmbedVolume).toHaveBeenCalledWith({
      iframe,
      volume: DEFAULT_PLAYBACK_DOCK_VOLUME,
    });
  });
});
