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

  return (
    <div className={styles.controls}>
      {isMobileLayout ? crateToggleButton : null}
      {volumeControl}
      <IconButton
        variant="queue"
        className={classNames(
          focusRingStyles.focusring,
          styles.controlButton,
          styles.queueButton,
          {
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
      {isPlaybackReady ? (
        <IconButton
          className={classNames(
            focusRingStyles.focusring,
            styles.controlButton,
            {
              [styles.videoButtonActive]: isVideoPanelExpanded,
            },
          )}
          iconClassName={styles.controlIcon}
          onClick={onVideoToggle}
          aria-expanded={isVideoPanelExpanded}
          aria-controls="release-playback-video-panel"
          aria-label={isVideoPanelExpanded ? "Hide video" : "Show video"}
          title={isVideoPanelExpanded ? "Hide video" : "Show video"}
        >
          <VideoIcon />
        </IconButton>
      ) : null}
      <IconButton
        className={classNames(focusRingStyles.focusring, styles.controlButton)}
        iconClassName={styles.controlIcon}
        onClick={onPlayPrevious}
        disabled={!hasPrevious}
        aria-label="Previous track"
        title="Previous track"
      >
        <TransportSkipPreviousIcon />
      </IconButton>
      <IconButton
        className={classNames(focusRingStyles.focusring, styles.controlButton)}
        iconClassName={styles.controlIcon}
        onClick={onTogglePlayback}
        disabled={!isPlaybackReady}
        aria-label={playPauseLabel}
        title={playPauseLabel}
      >
        {isPaused ? <PlayIcon /> : <PauseIcon />}
      </IconButton>
      <IconButton
        className={classNames(focusRingStyles.focusring, styles.controlButton)}
        iconClassName={styles.controlIcon}
        onClick={onPlayNext}
        disabled={!hasNext}
        aria-label="Next track"
        title="Next track"
      >
        <TransportSkipNextIcon />
      </IconButton>
    </div>
  );
};
