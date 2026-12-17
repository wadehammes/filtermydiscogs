import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { imperativelySyncPersistentYoutubeIframeToVideoId } from "src/components/PersistentYoutubeIframe/persistentYoutubeIframeVideoSwitch";
import {
  markPersistentYoutubeIframeImperativeLoadDispatched,
  resetPersistentYoutubeIframeImperativeLoadMark,
} from "src/utils/persistentYoutubeIframeImperativeLoadMark";
import {
  registerPlaybackDockVolumeRestore,
  registerPlaybackDockVolumeSilence,
  resetPlaybackDockVolumeApplyMemory,
} from "src/utils/playbackDockVolumeReapply";

describe("imperativelySyncPersistentYoutubeIframeToVideoId", () => {
  afterEach(() => {
    registerPlaybackDockVolumeRestore(() => {});
    registerPlaybackDockVolumeSilence(() => {});
    resetPlaybackDockVolumeApplyMemory();
    resetPersistentYoutubeIframeImperativeLoadMark();
  });

  it("notifies playback load started before imperative loadAndPlay", () => {
    const callOrder: string[] = [];
    const iframe = {} as HTMLIFrameElement;

    imperativelySyncPersistentYoutubeIframeToVideoId({
      iframe,
      targetVideoId: "abc12345678",
      loadedVideoId: "te2jJncBVG4",
      notifyPlaybackVideoLoadStarted: () => {
        callOrder.push("notifyPlaybackVideoLoadStarted");
      },
      notifyPlaybackVideoPresentationReady: jest.fn(),
      loadAndPlayYoutubeVideo: () => {
        callOrder.push("loadAndPlayYoutubeVideo");
      },
      refreshYoutubeEmbedPlayerLayout: jest.fn(),
      enableYoutubeIframeListening: jest.fn(),
    });

    expect(callOrder).toEqual([
      "notifyPlaybackVideoLoadStarted",
      "loadAndPlayYoutubeVideo",
    ]);
  });

  it("when hidden cold start targets a new upload, imperatively loadAndPlay and mute until PLAYING", () => {
    const restoreDockVolume = jest.fn();
    const silenceDockVolume = jest.fn();
    registerPlaybackDockVolumeRestore(restoreDockVolume);
    registerPlaybackDockVolumeSilence(silenceDockVolume);

    const notifyPlaybackVideoLoadStarted = jest.fn();
    const notifyPlaybackVideoPresentationReady = jest.fn();
    const loadAndPlayYoutubeVideo = jest.fn();
    const enableYoutubeIframeListening = jest.fn();
    const refreshYoutubeEmbedPlayerLayout = jest.fn();
    const iframe = {} as HTMLIFrameElement;

    const nextLoadedVideoId = imperativelySyncPersistentYoutubeIframeToVideoId({
      iframe,
      targetVideoId: "te2jJncBVG4",
      loadedVideoId: null,
      notifyPlaybackVideoLoadStarted,
      notifyPlaybackVideoPresentationReady,
      loadAndPlayYoutubeVideo,
      refreshYoutubeEmbedPlayerLayout,
      enableYoutubeIframeListening,
    });

    expect(nextLoadedVideoId).toBe("te2jJncBVG4");
    expect(notifyPlaybackVideoLoadStarted).toHaveBeenCalledWith("te2jJncBVG4");
    expect(loadAndPlayYoutubeVideo).toHaveBeenCalledWith({
      iframe,
      videoId: "te2jJncBVG4",
    });
    expect(enableYoutubeIframeListening).toHaveBeenCalledWith(iframe);
    expect(refreshYoutubeEmbedPlayerLayout).toHaveBeenCalledWith({ iframe });
    expect(silenceDockVolume).toHaveBeenCalledTimes(1);
    expect(notifyPlaybackVideoPresentationReady).not.toHaveBeenCalled();
  });

  it("when the upload is unchanged but video UI loading is active, notifies load started and refreshes embed layout", () => {
    const notifyPlaybackVideoLoadStarted = jest.fn();
    const notifyPlaybackVideoPresentationReady = jest.fn();
    const refreshYoutubeEmbedPlayerLayout = jest.fn();
    const iframe = {} as HTMLIFrameElement;

    imperativelySyncPersistentYoutubeIframeToVideoId({
      iframe,
      targetVideoId: "te2jJncBVG4",
      loadedVideoId: "te2jJncBVG4",
      deferPresentationReadyWhenVideoUiLoading: true,
      notifyPlaybackVideoLoadStarted,
      notifyPlaybackVideoPresentationReady,
      loadAndPlayYoutubeVideo: jest.fn(),
      refreshYoutubeEmbedPlayerLayout,
      enableYoutubeIframeListening: jest.fn(),
    });

    expect(notifyPlaybackVideoPresentationReady).not.toHaveBeenCalled();
    expect(notifyPlaybackVideoLoadStarted).toHaveBeenCalledWith("te2jJncBVG4");
    expect(refreshYoutubeEmbedPlayerLayout).toHaveBeenCalledWith({ iframe });
  });

  it("when provider already loadAndPlayed on iframe register, wires listening without a second loadAndPlay", () => {
    const loadAndPlayYoutubeVideo = jest.fn();
    const enableYoutubeIframeListening = jest.fn();
    const iframe = {} as HTMLIFrameElement;

    markPersistentYoutubeIframeImperativeLoadDispatched("te2jJncBVG4");

    imperativelySyncPersistentYoutubeIframeToVideoId({
      iframe,
      targetVideoId: "te2jJncBVG4",
      loadedVideoId: null,
      notifyPlaybackVideoLoadStarted: jest.fn(),
      notifyPlaybackVideoPresentationReady: jest.fn(),
      loadAndPlayYoutubeVideo,
      refreshYoutubeEmbedPlayerLayout: jest.fn(),
      enableYoutubeIframeListening,
    });

    expect(loadAndPlayYoutubeVideo).not.toHaveBeenCalled();
    expect(enableYoutubeIframeListening).toHaveBeenCalledWith(iframe);
  });

  it("calls presentation ready without loadAndPlay when the upload is unchanged", () => {
    const notifyPlaybackVideoLoadStarted = jest.fn();
    const notifyPlaybackVideoPresentationReady = jest.fn();
    const loadAndPlayYoutubeVideo = jest.fn();
    const iframe = {} as HTMLIFrameElement;

    const nextLoadedVideoId = imperativelySyncPersistentYoutubeIframeToVideoId({
      iframe,
      targetVideoId: "te2jJncBVG4",
      loadedVideoId: "te2jJncBVG4",
      notifyPlaybackVideoLoadStarted,
      notifyPlaybackVideoPresentationReady,
      loadAndPlayYoutubeVideo,
      refreshYoutubeEmbedPlayerLayout: jest.fn(),
      enableYoutubeIframeListening: jest.fn(),
    });

    expect(nextLoadedVideoId).toBe("te2jJncBVG4");
    expect(notifyPlaybackVideoPresentationReady).toHaveBeenCalledTimes(1);
    expect(notifyPlaybackVideoLoadStarted).not.toHaveBeenCalled();
    expect(loadAndPlayYoutubeVideo).not.toHaveBeenCalled();
  });
});
