export const LOGIN_PREVIEW_YOUTUBE_VIDEO_ID = "GIn5MjOrmbE";

export const LOGIN_PREVIEW_VIDEO_URL = `https://www.youtube-nocookie.com/watch?v=${LOGIN_PREVIEW_YOUTUBE_VIDEO_ID}`;

export const LOGIN_PREVIEW_VIDEO_WIDTH = 1680;
export const LOGIN_PREVIEW_VIDEO_HEIGHT = 1080;

export const LOGIN_PREVIEW_VIDEO_ASPECT_RATIO = `${LOGIN_PREVIEW_VIDEO_WIDTH} / ${LOGIN_PREVIEW_VIDEO_HEIGHT}`;

export const LOGIN_PREVIEW_YOUTUBE_PLAYBACK_QUALITY = "hd1080" as const;

export const LOGIN_PREVIEW_YOUTUBE_PLAYER_CONFIG = {
  cc_load_policy: 0,
  fs: 0,
  iv_load_policy: 3,
  rel: 0,
  vq: LOGIN_PREVIEW_YOUTUBE_PLAYBACK_QUALITY,
} as const;

type LoginPreviewYoutubeElement = HTMLElement & {
  pause?: () => void;
  api?: {
    pauseVideo?: () => void;
    setPlaybackQuality?: (quality: string) => void;
  };
};

export const requestLoginPreviewHd1080 = (
  playerElement: HTMLElement | null,
): void => {
  const player = playerElement as LoginPreviewYoutubeElement | null;

  player?.api?.setPlaybackQuality?.(LOGIN_PREVIEW_YOUTUBE_PLAYBACK_QUALITY);
};

export const pauseLoginPreviewPlayback = (
  playerElement: HTMLElement | null,
): void => {
  const player = playerElement as LoginPreviewYoutubeElement | null;

  if (!player) {
    return;
  }

  if (typeof player.pause === "function") {
    player.pause();
    return;
  }

  player.api?.pauseVideo?.();
};

export const pauseLoginPreviewPlayersInDocument = (): void => {
  if (typeof document === "undefined") {
    return;
  }

  for (const element of document.querySelectorAll("youtube-video")) {
    const player = element as HTMLElement;

    if (
      player.closest('[data-testid="fmdLoginPreviewDemo"]') ||
      (player.getAttribute("src") ?? "").includes(
        LOGIN_PREVIEW_YOUTUBE_VIDEO_ID,
      )
    ) {
      pauseLoginPreviewPlayback(player);
    }
  }
};
