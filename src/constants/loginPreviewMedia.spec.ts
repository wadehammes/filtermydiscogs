import { describe, expect, it, jest } from "@jest/globals";
import {
  LOGIN_PREVIEW_VIDEO_ASPECT_RATIO,
  LOGIN_PREVIEW_VIDEO_HEIGHT,
  LOGIN_PREVIEW_VIDEO_WIDTH,
  LOGIN_PREVIEW_YOUTUBE_PLAYBACK_QUALITY,
  LOGIN_PREVIEW_YOUTUBE_PLAYER_CONFIG,
  LOGIN_PREVIEW_YOUTUBE_VIDEO_ID,
  pauseLoginPreviewPlayback,
  pauseLoginPreviewPlayersInDocument,
  requestLoginPreviewHd1080,
} from "src/constants/loginPreviewMedia";

describe("loginPreviewMedia", () => {
  it("no-ops pause helpers when the player is missing or has no API", () => {
    expect(() => pauseLoginPreviewPlayback(null)).not.toThrow();
    expect(() => pauseLoginPreviewPlayback({} as HTMLElement)).not.toThrow();
    expect(() => requestLoginPreviewHd1080(null)).not.toThrow();
  });

  it("ignores unrelated youtube-video nodes in the document", () => {
    const pause = jest.fn();
    const other = document.createElement("youtube-video");
    other.setAttribute("src", "https://www.youtube-nocookie.com/watch?v=other");
    Object.assign(other, { pause });
    document.body.append(other);

    pauseLoginPreviewPlayersInDocument();

    expect(pause).not.toHaveBeenCalled();
    other.remove();
  });

  it("pauses via element pause or YouTube pauseVideo", () => {
    const pause = jest.fn();
    pauseLoginPreviewPlayback({ pause } as unknown as HTMLElement);
    expect(pause).toHaveBeenCalledTimes(1);

    const pauseVideo = jest.fn();
    pauseLoginPreviewPlayback({
      api: { pauseVideo },
    } as unknown as HTMLElement);
    expect(pauseVideo).toHaveBeenCalledTimes(1);
  });

  it("pauseLoginPreviewPlayersInDocument pauses login preview youtube-video nodes", () => {
    const pause = jest.fn();
    const demo = document.createElement("div");
    demo.setAttribute("data-testid", "fmdLoginPreviewDemo");
    const player = document.createElement("youtube-video");
    Object.assign(player, { pause });
    demo.append(player);
    document.body.append(demo);

    pauseLoginPreviewPlayersInDocument();

    expect(pause).toHaveBeenCalledTimes(1);
    demo.remove();

    const stray = document.createElement("youtube-video");
    stray.setAttribute(
      "src",
      `https://www.youtube-nocookie.com/watch?v=${LOGIN_PREVIEW_YOUTUBE_VIDEO_ID}`,
    );
    const strayPause = jest.fn();
    Object.assign(stray, { pause: strayPause });
    document.body.append(stray);

    pauseLoginPreviewPlayersInDocument();

    expect(strayPause).toHaveBeenCalledTimes(1);
    stray.remove();
  });

  it("requests hd1080 from the YouTube iframe API when available", () => {
    const setPlaybackQuality = jest.fn();

    requestLoginPreviewHd1080({
      api: { setPlaybackQuality },
    } as unknown as HTMLElement);

    expect(setPlaybackQuality).toHaveBeenCalledWith(
      LOGIN_PREVIEW_YOUTUBE_PLAYBACK_QUALITY,
    );
  });

  it("includes the vq embed hint for 1080p", () => {
    expect(LOGIN_PREVIEW_YOUTUBE_PLAYER_CONFIG.vq).toBe("hd1080");
  });

  it("uses the native walkthrough dimensions for the oversampled iframe", () => {
    expect(LOGIN_PREVIEW_VIDEO_ASPECT_RATIO).toBe("1680 / 1080");
    expect(LOGIN_PREVIEW_VIDEO_WIDTH).toBe(1680);
    expect(LOGIN_PREVIEW_VIDEO_HEIGHT).toBe(1080);
  });
});
