import { afterEach, describe, expect, it } from "@jest/globals";
import {
  armPlaybackDockVolumeRestoreOnAudibleConfirm,
  beginPlaybackDockVolumeForVideo,
  commitPlaybackDockVolumeOnPlayerEvent,
  registerPlaybackDockVolumeRestore,
  registerPlaybackDockVolumeSilence,
  resetPlaybackDockVolumeApplyMemory,
  resolvePlaybackDockVolumeOnPlayerEvent,
  restorePlaybackDockVolumeAfterTrackLoad,
  restorePlaybackDockVolumeWhenEmbedAudible,
} from "src/utils/playbackDockVolumeReapply";
import {
  YOUTUBE_PLAYER_STATE_CUED,
  YOUTUBE_PLAYER_STATE_PLAYING,
} from "src/utils/youtubeIframeEvents";

const playingStateChange = JSON.stringify({
  event: "onStateChange",
  info: YOUTUBE_PLAYER_STATE_PLAYING,
});

const playingInfoDelivery = JSON.stringify({
  event: "infoDelivery",
  info: { playerState: YOUTUBE_PLAYER_STATE_PLAYING, currentTime: 4 },
});

const cuedInfoDelivery = JSON.stringify({
  event: "infoDelivery",
  info: { playerState: YOUTUBE_PLAYER_STATE_CUED },
});

const imperativeMuteMemory = (videoId: string) => ({
  videoId,
  sawNonPlaying: false,
  appliedVideoId: null,
  muteUntilApplied: true,
  pendingRestoreOnConfirm: null,
});

describe("playbackDockVolumeReapply", () => {
  afterEach(() => {
    registerPlaybackDockVolumeRestore(() => {});
    registerPlaybackDockVolumeSilence(() => {});
    resetPlaybackDockVolumeApplyMemory();
  });

  it("applies the remembered volume on the first playing state change for a video", () => {
    const first = resolvePlaybackDockVolumeOnPlayerEvent({
      data: playingStateChange,
      videoId: "abc12345678",
      memory: imperativeMuteMemory("abc12345678"),
    });

    expect(first.apply).toBe(true);
    expect(first.silence).toBe(true);

    const repeat = resolvePlaybackDockVolumeOnPlayerEvent({
      data: playingStateChange,
      videoId: "abc12345678",
      memory: first.memory,
    });

    expect(repeat.apply).toBe(false);
    expect(repeat.silence).toBe(false);
  });

  it("mutes a new video on player events until the remembered volume is applied", () => {
    const cued = resolvePlaybackDockVolumeOnPlayerEvent({
      data: cuedInfoDelivery,
      videoId: "abc12345678",
      memory: imperativeMuteMemory("abc12345678"),
    });

    expect(cued.silence).toBe(true);
    expect(cued.apply).toBe(false);
  });

  it("ignores a leftover playing info delivery until the player has left playing", () => {
    const stalePlaying = resolvePlaybackDockVolumeOnPlayerEvent({
      data: playingInfoDelivery,
      videoId: "def98765432",
      memory: {
        videoId: "abc12345678",
        sawNonPlaying: true,
        appliedVideoId: "abc12345678",
        muteUntilApplied: true,
        pendingRestoreOnConfirm: null,
      },
    });

    expect(stalePlaying.apply).toBe(false);

    const cued = resolvePlaybackDockVolumeOnPlayerEvent({
      data: cuedInfoDelivery,
      videoId: "def98765432",
      memory: imperativeMuteMemory("def98765432"),
    });

    expect(cued.apply).toBe(false);
    expect(cued.memory.sawNonPlaying).toBe(true);

    const playing = resolvePlaybackDockVolumeOnPlayerEvent({
      data: playingInfoDelivery,
      videoId: "def98765432",
      memory: cued.memory,
    });

    expect(playing.apply).toBe(true);
  });

  it("restores dock volume when the first playing state change applies", () => {
    const callOrder: string[] = [];
    const restoreVolume = jest.fn(() => {
      callOrder.push("restore");
    });
    const silenceVolume = jest.fn(() => {
      callOrder.push("silence");
    });
    registerPlaybackDockVolumeRestore(restoreVolume);
    registerPlaybackDockVolumeSilence(silenceVolume);

    beginPlaybackDockVolumeForVideo("abc12345678");
    commitPlaybackDockVolumeOnPlayerEvent({
      data: playingStateChange,
      videoId: "abc12345678",
    });

    expect(callOrder).toEqual(["silence", "silence", "restore"]);
    expect(restoreVolume).toHaveBeenCalledTimes(1);

    beginPlaybackDockVolumeForVideo("def98765432");
    commitPlaybackDockVolumeOnPlayerEvent({
      data: cuedInfoDelivery,
      videoId: "def98765432",
    });
    commitPlaybackDockVolumeOnPlayerEvent({
      data: playingInfoDelivery,
      videoId: "def98765432",
    });

    expect(restoreVolume).toHaveBeenCalledTimes(2);
  });

  it("mutes again when the same upload loads before the next playing event", () => {
    const silenceVolume = jest.fn();
    const restoreVolume = jest.fn();
    registerPlaybackDockVolumeSilence(silenceVolume);
    registerPlaybackDockVolumeRestore(restoreVolume);

    beginPlaybackDockVolumeForVideo("abc12345678");
    commitPlaybackDockVolumeOnPlayerEvent({
      data: playingStateChange,
      videoId: "abc12345678",
    });
    beginPlaybackDockVolumeForVideo("abc12345678");
    commitPlaybackDockVolumeOnPlayerEvent({
      data: playingStateChange,
      videoId: "abc12345678",
    });

    expect(silenceVolume).toHaveBeenCalledTimes(4);
    expect(restoreVolume).toHaveBeenCalledTimes(2);
  });

  it("mutes and then restores when player events arrive before the embed video id is set", () => {
    const silenceVolume = jest.fn();
    const restoreVolume = jest.fn();
    registerPlaybackDockVolumeSilence(silenceVolume);
    registerPlaybackDockVolumeRestore(restoreVolume);

    beginPlaybackDockVolumeForVideo("abc12345678");
    commitPlaybackDockVolumeOnPlayerEvent({
      data: cuedInfoDelivery,
      videoId: null,
    });
    commitPlaybackDockVolumeOnPlayerEvent({
      data: playingStateChange,
      videoId: null,
    });

    expect(silenceVolume).toHaveBeenCalledTimes(3);
    expect(restoreVolume).toHaveBeenCalledTimes(1);
  });

  it("invokes the dock volume restore registered for the playing event", () => {
    const restore = jest.fn();
    registerPlaybackDockVolumeRestore(restore);

    restorePlaybackDockVolumeAfterTrackLoad();

    expect(restore).toHaveBeenCalledTimes(1);
  });

  it("arms bootstrap autoplay restore without muting the dock on wire-up", () => {
    const restoreVolume = jest.fn();
    const silenceVolume = jest.fn();
    registerPlaybackDockVolumeRestore(restoreVolume);
    registerPlaybackDockVolumeSilence(silenceVolume);

    armPlaybackDockVolumeRestoreOnAudibleConfirm("abc12345678");

    expect(silenceVolume).not.toHaveBeenCalled();
    expect(restoreVolume).not.toHaveBeenCalled();

    commitPlaybackDockVolumeOnPlayerEvent({
      data: playingInfoDelivery,
      videoId: "abc12345678",
    });

    expect(restoreVolume).not.toHaveBeenCalled();

    expect(restorePlaybackDockVolumeWhenEmbedAudible("abc12345678")).toBe(true);
    expect(restoreVolume).toHaveBeenCalledTimes(1);

    expect(restorePlaybackDockVolumeWhenEmbedAudible("abc12345678")).toBe(
      false,
    );
  });

  it("resolvePlaybackDockVolumeOnPlayerEvent does not apply on playing infoDelivery when only bootstrap restore is armed", () => {
    const decision = resolvePlaybackDockVolumeOnPlayerEvent({
      data: playingInfoDelivery,
      videoId: "abc12345678",
      memory: {
        videoId: "abc12345678",
        sawNonPlaying: false,
        appliedVideoId: null,
        muteUntilApplied: false,
        pendingRestoreOnConfirm: "abc12345678",
      },
    });

    expect(decision.apply).toBe(false);
    expect(decision.silence).toBe(false);
    expect(decision.memory.pendingRestoreOnConfirm).toBe("abc12345678");
  });
});
