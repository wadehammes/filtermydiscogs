"use client";

import classNames from "classnames";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PERSISTENT_YOUTUBE_IFRAME_ID } from "src/components/PersistentYoutubeIframe/persistentYoutubeIframe.constants";
import { imperativelySyncPersistentYoutubeIframeToVideoId } from "src/components/PersistentYoutubeIframe/persistentYoutubeIframeVideoSwitch";
import { GTM_YOUTUBE_IFRAME_INSPECTED_ATTR } from "src/constants/analytics";
import { useReleasePlaybackIframeActions } from "src/context/releasePlayback.context";
import {
  loadAndPlayYoutubeVideo,
  refreshYoutubeEmbedPlayerLayout,
  syncYoutubeEmbedPlaybackProgress,
} from "src/utils/postYoutubePlayerCommand";
import { buildClientYoutubeEmbedUrl } from "src/utils/releasePlayback";
import { enableYoutubeIframeListening } from "src/utils/youtubeIframeEvents";
import styles from "./PersistentYoutubeIframe.module.css";

const isIframeEmbedDocumentComplete = (iframe: HTMLIFrameElement): boolean => {
  try {
    return iframe.contentDocument?.readyState === "complete";
  } catch {
    return false;
  }
};

interface PersistentYoutubeIframeProps {
  videoId: string;
  videoTitle: string;
  autoplay?: boolean;
  deferVideoLoad?: boolean;
  isPlaybackVideoLoading?: boolean;
  variant?: "hidden" | "visible";
}

export const PersistentYoutubeIframe = ({
  videoId,
  videoTitle,
  autoplay = false,
  deferVideoLoad = false,
  isPlaybackVideoLoading = false,
  variant = "hidden",
}: PersistentYoutubeIframeProps) => {
  const {
    registerPlaybackIframe,
    notifyPlaybackIframeLoaded,
    notifyPlaybackVideoLoadStarted,
    notifyPlaybackVideoPresentationReady,
    resumePlaybackFromGesture,
  } = useReleasePlaybackIframeActions();

  const registerPlaybackIframeRef = useRef(registerPlaybackIframe);
  registerPlaybackIframeRef.current = registerPlaybackIframe;

  const [bootstrapVideoId] = useState(videoId);
  const [bootstrapAutoplay] = useState(autoplay);
  const loadedVideoIdRef = useRef<string | null>(null);
  const iframeHasLoadedRef = useRef(false);
  const iframeLoadEventSeenRef = useRef(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const iframeLoadFallbackTimeoutRef = useRef<number | null>(null);
  const previousPlaybackVideoLoadingRef = useRef(isPlaybackVideoLoading);
  const handleIframeLoadRef = useRef<() => void>(() => {});
  const applyIframeReadyRef = useRef<(fromLoadEvent: boolean) => void>(
    () => {},
  );

  const embedUrl = useMemo(
    () =>
      buildClientYoutubeEmbedUrl({
        videoId: bootstrapVideoId,
        autoplay: bootstrapAutoplay,
      }) ?? "about:blank",
    [bootstrapAutoplay, bootstrapVideoId],
  );

  const clearIframeLoadFallback = useCallback(() => {
    if (iframeLoadFallbackTimeoutRef.current === null) {
      return;
    }

    window.clearTimeout(iframeLoadFallbackTimeoutRef.current);
    iframeLoadFallbackTimeoutRef.current = null;
  }, []);

  const scheduleIframeLoadFallback = useCallback(
    (iframe: HTMLIFrameElement) => {
      clearIframeLoadFallback();
      iframeLoadFallbackTimeoutRef.current = window.setTimeout(() => {
        iframeLoadFallbackTimeoutRef.current = null;

        if (iframeLoadEventSeenRef.current || iframeRef.current !== iframe) {
          return;
        }

        applyIframeReadyRef.current(false);
      }, 250);
    },
    [clearIframeLoadFallback],
  );

  const setIframeRef = useCallback(
    (node: HTMLIFrameElement | null) => {
      const previousNode = iframeRef.current;

      if (previousNode && previousNode !== node) {
        previousNode.removeEventListener("load", handleIframeLoadRef.current);
      }

      clearIframeLoadFallback();
      iframeRef.current = node;
      registerPlaybackIframeRef.current(node);

      if (!node) {
        return;
      }

      node.addEventListener("load", handleIframeLoadRef.current);
      scheduleIframeLoadFallback(node);
    },
    [clearIframeLoadFallback, scheduleIframeLoadFallback],
  );

  const refreshVisibleEmbedPlayback = useCallback(() => {
    const iframe = iframeRef.current;
    refreshYoutubeEmbedPlayerLayout({ iframe });
    syncYoutubeEmbedPlaybackProgress(iframe);
  }, []);

  const syncIframeToVideoId = useCallback(
    (targetVideoId: string) => {
      loadedVideoIdRef.current =
        imperativelySyncPersistentYoutubeIframeToVideoId({
          iframe: iframeRef.current,
          targetVideoId,
          loadedVideoId: loadedVideoIdRef.current,
          deferPresentationReadyWhenVideoUiLoading: isPlaybackVideoLoading,
          notifyPlaybackVideoLoadStarted,
          notifyPlaybackVideoPresentationReady,
          loadAndPlayYoutubeVideo,
          refreshYoutubeEmbedPlayerLayout,
          enableYoutubeIframeListening,
        });
    },
    [
      isPlaybackVideoLoading,
      notifyPlaybackVideoLoadStarted,
      notifyPlaybackVideoPresentationReady,
    ],
  );

  const applyIframeReady = useCallback(
    (fromLoadEvent: boolean) => {
      if (fromLoadEvent) {
        if (iframeLoadEventSeenRef.current) {
          return;
        }

        iframeLoadEventSeenRef.current = true;
        clearIframeLoadFallback();
      } else if (iframeHasLoadedRef.current) {
        return;
      }

      const alreadyApplied = iframeHasLoadedRef.current;
      iframeHasLoadedRef.current = true;

      if (deferVideoLoad) {
        notifyPlaybackIframeLoaded();
        return;
      }

      if (!alreadyApplied) {
        syncIframeToVideoId(videoId);
      }

      notifyPlaybackIframeLoaded();
      resumePlaybackFromGesture();
    },
    [
      clearIframeLoadFallback,
      deferVideoLoad,
      notifyPlaybackIframeLoaded,
      resumePlaybackFromGesture,
      syncIframeToVideoId,
      videoId,
    ],
  );

  const handleIframeLoad = useCallback(() => {
    applyIframeReady(true);
  }, [applyIframeReady]);

  handleIframeLoadRef.current = handleIframeLoad;
  applyIframeReadyRef.current = applyIframeReady;

  useEffect(() => {
    if (deferVideoLoad || !iframeHasLoadedRef.current) {
      return;
    }

    syncIframeToVideoId(videoId);
  }, [deferVideoLoad, syncIframeToVideoId, videoId]);

  useEffect(() => {
    const iframe = iframeRef.current;

    if (!(iframe && isIframeEmbedDocumentComplete(iframe))) {
      return undefined;
    }

    handleIframeLoad();

    return undefined;
  }, [handleIframeLoad]);

  useEffect(() => () => clearIframeLoadFallback(), [clearIframeLoadFallback]);

  useEffect(() => {
    if (variant !== "visible") {
      return;
    }

    refreshVisibleEmbedPlayback();
  }, [refreshVisibleEmbedPlayback, variant]);

  useEffect(() => {
    const wasLoading = previousPlaybackVideoLoadingRef.current;
    previousPlaybackVideoLoadingRef.current = isPlaybackVideoLoading;

    if (variant !== "visible" || !wasLoading || isPlaybackVideoLoading) {
      return;
    }

    refreshVisibleEmbedPlayback();
  }, [isPlaybackVideoLoading, refreshVisibleEmbedPlayback, variant]);

  useEffect(() => {
    if (variant !== "visible") {
      return;
    }

    const handleDocumentVisible = () => {
      if (document.visibilityState !== "visible") {
        return;
      }

      refreshVisibleEmbedPlayback();
    };

    document.addEventListener("visibilitychange", handleDocumentVisible);

    return () => {
      document.removeEventListener("visibilitychange", handleDocumentVisible);
    };
  }, [refreshVisibleEmbedPlayback, variant]);

  return (
    <iframe
      ref={setIframeRef}
      id={PERSISTENT_YOUTUBE_IFRAME_ID}
      src={embedUrl}
      title={videoTitle}
      {...{ [GTM_YOUTUBE_IFRAME_INSPECTED_ATTR]: "true" }}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      className={classNames({
        [styles.iframeHidden]: variant === "hidden",
        [styles.iframeVisible]: variant === "visible",
      })}
      data-testid="fmdPersistentYoutubeIframe"
      data-variant={variant}
    />
  );
};
