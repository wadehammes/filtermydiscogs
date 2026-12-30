"use client";

import classNames from "classnames";
import type { ReactNode } from "react";
import {
  TransportSkipNextIcon,
  TransportSkipPreviousIcon,
} from "src/components/TransportSkipIcons/TransportSkipIcons.component";
import { ListThinIcon } from "src/styles/icons/ListThinIcon.component";
import PauseIcon from "src/styles/icons/pause-thin.svg";
import PlayIcon from "src/styles/icons/play-thin.svg";
import VideoIcon from "src/styles/icons/video-thin.svg";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { IconButton } from "src/ui/IconButton/IconButton.component";
import styles from "./ReleaseMiniPlayer.module.css";

interface ReleaseMiniPlayerTransportControlsProps {
  volumeControl?: ReactNode;
  isMobileLayout: boolean;
  crateToggleButton: ReactNode;
  isQueueOpen: boolean;
  queueButtonAriaLabel: string;
  queueButtonAddon?: ReactNode;
  onQueueToggle: () => void;
  isPlaybackReady: boolean;
  isVideoPanelExpanded: boolean;
  onVideoToggle: () => void;
  hasPrevious: boolean;
  hasNext: boolean;
  isPaused: boolean;
  onPlayPrevious: () => void;
  onTogglePlayback: () => void;
  onPlayNext: () => void;
}

export const ReleaseMiniPlayerTransportControls = ({
  volumeControl,
  isMobileLayout,
  crateToggleButton,
  isQueueOpen,
  queueButtonAriaLabel,
  queueButtonAddon,
  onQueueToggle,
  isPlaybackReady,
  isVideoPanelExpanded,
  onVideoToggle,
  hasPrevious,
  hasNext,
  isPaused,
  onPlayPrevious,
  onTogglePlayback,
  onPlayNext,
}: ReleaseMiniPlayerTransportControlsProps) => {
  const playPauseLabel = isPaused ? "Play" : "Pause";

  const queueButton = (
    <IconButton
      variant="queue"
      className={classNames(
        focusRingStyles.focusring,
        styles.controlButton,
        styles.queueButton,
        {
          [styles.controlButtonSegment]: isMobileLayout,
          [styles.queueButtonActive]: isQueueOpen,
        },
      )}
      iconClassName={styles.controlIcon}
      addon={queueButtonAddon}
      onClick={onQueueToggle}
      aria-expanded={isQueueOpen}
      aria-label={queueButtonAriaLabel}
      title="Playback queue"
    >
      <ListThinIcon />
    </IconButton>
  );

  const videoButton =
    isMobileLayout || isPlaybackReady ? (
      <IconButton
        className={classNames(focusRingStyles.focusring, styles.controlButton, {
          [styles.controlButtonSegment]: isMobileLayout,
          [styles.videoButtonActive]: isVideoPanelExpanded,
        })}
        iconClassName={styles.controlIcon}
        onClick={onVideoToggle}
        disabled={!isPlaybackReady}
        aria-expanded={isVideoPanelExpanded}
        aria-controls="release-playback-video-panel"
        aria-label={isVideoPanelExpanded ? "Hide video" : "Show video"}
        title={isVideoPanelExpanded ? "Hide video" : "Show video"}
      >
        <VideoIcon />
      </IconButton>
    ) : null;

  const transportButtonClass = (options?: { primary?: boolean }) =>
    classNames(focusRingStyles.focusring, styles.controlButton, {
      [styles.controlButtonSegment]: isMobileLayout,
      [styles.controlButtonSegmentPrimary]: isMobileLayout && options?.primary,
    });

  const previousButton = (
    <IconButton
      className={transportButtonClass()}
      iconClassName={styles.controlIcon}
      onClick={onPlayPrevious}
      disabled={!hasPrevious}
      aria-label="Previous track"
      title="Previous track"
    >
      <TransportSkipPreviousIcon />
    </IconButton>
  );

  const playPauseButton = (
    <IconButton
      className={transportButtonClass({ primary: true })}
      iconClassName={styles.controlIcon}
      onClick={onTogglePlayback}
      disabled={!isPlaybackReady}
      aria-label={playPauseLabel}
      title={playPauseLabel}
      {...(isMobileLayout ? { "data-primary-transport": true } : {})}
    >
      {isPaused ? <PlayIcon /> : <PauseIcon />}
    </IconButton>
  );

  const nextButton = (
    <IconButton
      className={transportButtonClass()}
      iconClassName={styles.controlIcon}
      onClick={onPlayNext}
      disabled={!hasNext}
      aria-label="Next track"
      title="Next track"
    >
      <TransportSkipNextIcon />
    </IconButton>
  );

  if (isMobileLayout) {
    const segmentSlots: { key: string; node: ReactNode }[] = [
      { key: "crate", node: crateToggleButton },
      ...(volumeControl ? [{ key: "volume", node: volumeControl }] : []),
      { key: "queue", node: queueButton },
      { key: "video", node: videoButton },
      { key: "previous", node: previousButton },
      { key: "play-pause", node: playPauseButton },
      { key: "next", node: nextButton },
    ];

    return (
      <div
        className={styles.controlsSegmented}
        data-testid="fmdReleaseMiniPlayerTransportSegments"
        data-segment-count={segmentSlots.length}
      >
        {segmentSlots.map(({ key, node }) => (
          <div className={styles.controlSegment} key={key}>
            {node}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.controls}>
      {volumeControl}
      {queueButton}
      {videoButton}
      {previousButton}
      {playPauseButton}
      {nextButton}
    </div>
  );
};
