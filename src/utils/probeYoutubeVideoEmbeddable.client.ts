import {
  YOUTUBE_EMBED_ERROR_EMBED_DISABLED,
  YOUTUBE_EMBED_ERROR_EMBED_DISABLED_ALT,
  YOUTUBE_EMBED_ERROR_VIDEO_UNAVAILABLE,
} from "src/utils/playbackSkippedTrackLog";
import { buildClientYoutubeEmbedUrl } from "src/utils/releasePlayback";
import {
  parseYoutubeEmbedReadyFromMessage,
  parseYoutubePlayerErrorFromMessage,
} from "src/utils/youtubeIframeEvents";
import { isValidYoutubeVideoId } from "src/utils/youtubeVideoId";

const PROBE_YOUTUBE_EMBED_TIMEOUT_MS = 8_000;

export type YoutubeEmbeddableProbeResult =
  | "embeddable"
  | "not_embeddable"
  | "unknown";

const resolveYoutubeEmbeddableFromErrorCode = (
  errorCode: number,
): YoutubeEmbeddableProbeResult => {
  if (
    errorCode === YOUTUBE_EMBED_ERROR_EMBED_DISABLED ||
    errorCode === YOUTUBE_EMBED_ERROR_EMBED_DISABLED_ALT ||
    errorCode === YOUTUBE_EMBED_ERROR_VIDEO_UNAVAILABLE ||
    errorCode === 2
  ) {
    return "not_embeddable";
  }

  return "unknown";
};

export const probeYoutubeVideoEmbeddable = (
  videoId: string,
): Promise<YoutubeEmbeddableProbeResult> => {
  const trimmed = videoId.trim();

  if (!isValidYoutubeVideoId(trimmed)) {
    return Promise.resolve("unknown");
  }

  if (typeof document === "undefined") {
    return Promise.resolve("unknown");
  }

  return new Promise((resolve) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("tabindex", "-1");
    iframe.setAttribute("aria-hidden", "true");
    iframe.title = "YouTube embed probe";
    iframe.style.cssText =
      "position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px";
    const embedUrl = buildClientYoutubeEmbedUrl({
      videoId: trimmed,
      autoplay: false,
    });

    if (!embedUrl) {
      resolve("unknown");
      return;
    }

    iframe.src = embedUrl;

    let settled = false;

    const finish = (result: YoutubeEmbeddableProbeResult) => {
      if (settled) {
        return;
      }

      settled = true;
      window.clearTimeout(timeoutId);
      window.removeEventListener("message", onMessage);
      iframe.remove();
      resolve(result);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) {
        return;
      }

      if (parseYoutubeEmbedReadyFromMessage(event.data)) {
        finish("embeddable");
        return;
      }

      const errorCode = parseYoutubePlayerErrorFromMessage(event.data);

      if (errorCode !== null) {
        finish(resolveYoutubeEmbeddableFromErrorCode(errorCode));
      }
    };

    const timeoutId = window.setTimeout(
      () => finish("unknown"),
      PROBE_YOUTUBE_EMBED_TIMEOUT_MS,
    );

    window.addEventListener("message", onMessage);
    document.body.appendChild(iframe);
  });
};
