"use client";

import { Popover } from "@base-ui/react/popover";
import classNames from "classnames";
import { useCallback, useEffect, useState } from "react";
import { PlaybackDockSlider } from "src/components/PlaybackDockSlider/PlaybackDockSlider.component";
import miniPlayerStyles from "src/components/ReleaseMiniPlayer/ReleaseMiniPlayer.module.css";
import { COMPACT_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import {
  useReleasePlaybackActions,
  useReleasePlaybackState,
} from "src/context/releasePlayback.context";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import VolumeMuteIcon from "src/styles/icons/volume-mute-thin.svg";
import VolumeIcon from "src/styles/icons/volume-thin.svg";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { IconButton } from "src/ui/IconButton/IconButton.component";
import { readPlaybackDockVolume } from "src/utils/playbackDockVolumeStorage";
import styles from "./ReleaseMiniPlayerDigControls.module.css";

interface ReleaseMiniPlayerVolumePopoverProps {
  disabled?: boolean | undefined;
}

export const ReleaseMiniPlayerVolumePopover = ({
  disabled = false,
}: ReleaseMiniPlayerVolumePopoverProps) => {
  "use memo";
  const { isPlaybackDockMuted } = useReleasePlaybackState();
  const { setPlaybackVolume, togglePlaybackMute } = useReleasePlaybackActions();
  const isMobileLayout = useMediaQuery(COMPACT_LAYOUT_MEDIA_QUERY);
  const [open, setOpen] = useState(false);
  const [volume, setVolume] = useState(() => readPlaybackDockVolume());

  useEffect(() => {
    if (!isPlaybackDockMuted) {
      setVolume(readPlaybackDockVolume());
    }
  }, [isPlaybackDockMuted]);

  const handleVolumeCommitted = useCallback(
    (value: number) => {
      setVolume(value);
      setPlaybackVolume(value);
    },
    [setPlaybackVolume],
  );

  const handleMuteToggle = useCallback(() => {
    togglePlaybackMute();
  }, [togglePlaybackMute]);

  return (
    <Popover.Root open={open} onOpenChange={setOpen} modal={false}>
      <Popover.Trigger
        disabled={disabled}
        render={
          <IconButton
            className={classNames(
              focusRingStyles.focusring,
              miniPlayerStyles.controlButton,
              styles.volumeTrigger,
              {
                [miniPlayerStyles.controlButtonSegment]: isMobileLayout,
                [styles.volumeTriggerActive]: open,
              },
            )}
            iconClassName={styles.volumeIcon}
            aria-label="Playback volume"
            title="Volume"
          >
            {isPlaybackDockMuted ? <VolumeMuteIcon /> : <VolumeIcon />}
          </IconButton>
        }
      />
      <Popover.Portal>
        <Popover.Positioner
          align="center"
          className={styles.volumePositioner}
          side="top"
          sideOffset={10}
        >
          <Popover.Popup
            className={styles.volumePopover}
            data-testid="fmdReleaseMiniPlayerVolumePopover"
          >
            <PlaybackDockSlider
              ariaLabel="Playback volume"
              className={styles.volumeSliderVertical}
              disabled={disabled}
              max={100}
              min={0}
              onValueChange={setVolume}
              onValueCommitted={handleVolumeCommitted}
              orientation="vertical"
              step={1}
              testId="fmdPlaybackDockVolumeSlider"
              value={isPlaybackDockMuted ? 0 : volume}
            />
            <IconButton
              aria-label={isPlaybackDockMuted ? "Unmute" : "Mute"}
              className={classNames(
                focusRingStyles.focusring,
                styles.volumeMuteAction,
              )}
              disabled={disabled}
              iconClassName={styles.volumeIcon}
              onClick={handleMuteToggle}
              title={isPlaybackDockMuted ? "Unmute" : "Mute"}
            >
              {isPlaybackDockMuted ? <VolumeMuteIcon /> : <VolumeIcon />}
            </IconButton>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
};
