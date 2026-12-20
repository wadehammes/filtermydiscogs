"use client";

import classNames from "classnames";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  LOGIN_PREVIEW_VIDEO_ASPECT_RATIO,
  LOGIN_PREVIEW_VIDEO_URL,
  LOGIN_PREVIEW_YOUTUBE_PLAYER_CONFIG,
  pauseLoginPreviewPlayback,
  requestLoginPreviewHd1080,
} from "src/constants/loginPreviewMedia";
import FMDIcon from "src/styles/icons/fmd-icon.svg";
import { scheduleIdleWork } from "src/utils/scheduleIdleWork";
import YouTubeVideo from "youtube-video-element/react";
import styles from "./LoginPreviewDemo.module.css";

type LoginPreviewDemoProps = {
  className?: string | undefined;
};

export const LoginPreviewDemo = ({ className }: LoginPreviewDemoProps) => {
  const [mountPlayer, setMountPlayer] = useState(false);
  const previewPlayerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let cancelled = false;

    scheduleIdleWork(() => {
      if (!cancelled) {
        setMountPlayer(true);
      }
    });

    return () => {
      cancelled = true;
      pauseLoginPreviewPlayback(previewPlayerRef.current);
      setMountPlayer(false);
    };
  }, []);

  const requestHd1080 = useCallback(() => {
    requestLoginPreviewHd1080(previewPlayerRef.current);
  }, []);

  const setPreviewPlayerRef = useCallback(
    (node: HTMLElement | null) => {
      const previousNode = previewPlayerRef.current;

      if (
        previousNode &&
        typeof previousNode.removeEventListener === "function"
      ) {
        previousNode.removeEventListener("loadcomplete", requestHd1080);
      }

      previewPlayerRef.current = node;

      if (node && typeof node.addEventListener === "function") {
        node.addEventListener("loadcomplete", requestHd1080);
      }
    },
    [requestHd1080],
  );

  return (
    <div
      aria-hidden="true"
      className={classNames(styles.demo, className)}
      data-testid="fmdLoginPreviewDemo"
    >
      <div className={styles.frame}>
        <div className={styles.titleBar} aria-hidden="true">
          <span className={styles.trafficLight} />
          <span className={styles.trafficLight} />
          <span className={styles.trafficLight} />
        </div>
        <section
          className={styles.viewport}
          style={{ aspectRatio: LOGIN_PREVIEW_VIDEO_ASPECT_RATIO }}
        >
          {mountPlayer ? (
            <YouTubeVideo
              ref={setPreviewPlayerRef}
              className={styles.previewPlayer}
              config={LOGIN_PREVIEW_YOUTUBE_PLAYER_CONFIG}
              autoplay
              controls
              loop
              muted
              onPlay={requestHd1080}
              playsInline
              src={LOGIN_PREVIEW_VIDEO_URL}
            />
          ) : null}
          <div aria-hidden="true" className={styles.brandMark}>
            <FMDIcon className={styles.brandIcon} />
          </div>
        </section>
      </div>
    </div>
  );
};
