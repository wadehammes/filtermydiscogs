"use client";

import classNames from "classnames";
import Image from "next/image";
import type { ReactNode } from "react";
import { PlayingIndicator } from "src/components/PlayingIndicator/PlayingIndicator.component";
import tracklistStyles from "src/components/ReleaseTracklist/ReleaseTracklist.module.css";
import {
  REPORT_WRONG_PUBLIC_PLAYBACK_VIDEO_ARIA_LABEL,
  REPORT_WRONG_PUBLIC_PLAYBACK_VIDEO_BUTTON_LABEL,
} from "src/constants/accessibilityLabels.constants";
import {
  useReleasePlaybackActions,
  useReleasePlaybackState,
} from "src/context/releasePlayback.context";
import { useReleaseCardOpenHandler } from "src/hooks/useReleaseCardOpenHandler.hook";
import PauseIcon from "src/styles/icons/pause-thin.svg";
import PlayIcon from "src/styles/icons/play-thin.svg";
import skeletonPulseStyles from "src/styles/modules/skeleton-pulse.module.css";
import textActionStyles from "src/styles/modules/text-action.module.css";
import type { DiscogsRelease } from "src/types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { buildPublicPlaybackVideoReportEntry } from "src/utils/buildPublicPlaybackVideoReportEntry";
import { definedProps } from "src/utils/definedProps";
import { openPlaybackSkipReportDialog } from "src/utils/playbackSkipUserReportDialogBridge";
import { isPlaylistTrackActiveInPlayback } from "src/utils/playlistPlayback";
import { resolvePlaylistTrackReleaseMetaLine } from "src/utils/playlistTrackDisplay";
import { resolveReleaseDisplayImageUrl } from "src/utils/releaseAlbumCover";
import { formatTrackPositionTitle } from "src/utils/userTrack";
import styles from "./PublicPlaylistTrackItem.module.css";

export interface PublicPlaylistTrackItemProps {
  playlistId: string;
  track: PlaylistTrackRow;
  release: DiscogsRelease | null;
  index: number;
  trackDuration?: string | null;
  requireYoutubeForPlayback?: boolean;
  onReleaseClick?: (instanceId: string) => void;
  onPlayTrack: (track: PlaylistTrackRow) => void;
  onWarmPlaylistTrackPlayback?: (track: PlaylistTrackRow) => void;
}

export const PublicPlaylistTrackItem = ({
  playlistId,
  track,
  release,
  index,
  trackDuration = null,
  requireYoutubeForPlayback = false,
  onReleaseClick,
  onPlayTrack,
  onWarmPlaylistTrackPlayback,
}: PublicPlaylistTrackItemProps) => {
  const playbackState = useReleasePlaybackState();
  const { togglePlayback } = useReleasePlaybackActions();
  const isActiveInPlayback =
    playbackState.isMiniPlayerVisible &&
    isPlaylistTrackActiveInPlayback(track, playbackState);
  const isPlaybackPaused = playbackState.isPaused || !playbackState.isPlaying;
  const { openRelease, prefetchReleaseOpen, prefetchPointerProps, canOpen } =
    useReleaseCardOpenHandler({
      release,
      onReleaseClick,
      prefetchPublicShare: true,
    });

  const imageUrl = release
    ? resolveReleaseDisplayImageUrl(release) || null
    : null;

  const trackLabel = formatTrackPositionTitle(
    track.track_position,
    track.track_title,
  );
  const metaLine = resolvePlaylistTrackReleaseMetaLine(track, release);
  const hasYoutubePlayback = Boolean(track.youtube_id?.trim());
  const canTriggerPlayback = !requireYoutubeForPlayback || hasYoutubePlayback;

  const handlePlaybackControl = () => {
    if (!canTriggerPlayback) {
      return;
    }

    if (isActiveInPlayback) {
      togglePlayback();
      return;
    }

    onPlayTrack(track);
  };

  const handleWarmPlaylistPlayback = () => {
    if (canTriggerPlayback) {
      onWarmPlaylistTrackPlayback?.(track);
    }
  };

  const handleReportWrongVideo = () => {
    openPlaybackSkipReportDialog(
      buildPublicPlaybackVideoReportEntry(playlistId, track, release),
    );
  };

  let playbackControlLabel = `Play ${trackLabel}`;

  if (isActiveInPlayback) {
    playbackControlLabel = isPlaybackPaused
      ? `Resume ${trackLabel}`
      : `Pause ${trackLabel}`;
  }

  let playbackControlIcon: ReactNode = <PlayIcon aria-hidden />;
  if (isActiveInPlayback) {
    playbackControlIcon = isPlaybackPaused ? (
      <PauseIcon aria-hidden />
    ) : (
      <PlayingIndicator isPaused={false} />
    );
  }

  return (
    <li
      className={classNames(tracklistStyles.trackItem, {
        [tracklistStyles.trackItemActive]: isActiveInPlayback,
      })}
      data-testid="fmdPublicPlaylistTrackItem"
      {...(isActiveInPlayback ? { "data-playlist-track-active": "" } : {})}
      {...definedProps(prefetchPointerProps ?? {})}
    >
      <div
        className={styles.trackRow}
        {...definedProps(
          onWarmPlaylistTrackPlayback
            ? { onPointerEnter: handleWarmPlaylistPlayback }
            : {},
        )}
      >
        <span
          className={classNames(
            tracklistStyles.trackPosition,
            styles.indexCell,
          )}
        >
          {index}
        </span>
        <button
          type="button"
          className={classNames(
            focusRingStyles.focusring,
            styles.artworkButton,
          )}
          onClick={openRelease}
          disabled={!canOpen}
          aria-label={
            release
              ? `Open ${release.basic_information.title}`
              : "Release unavailable"
          }
          {...definedProps(canOpen ? { onFocus: prefetchReleaseOpen } : {})}
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              height={56}
              width={56}
              quality={100}
              alt=""
              className={styles.artworkImage}
              loading="lazy"
              sizes="56px"
            />
          ) : (
            <span
              className={classNames(
                skeletonPulseStyles.pulsesurface,
                styles.artworkPlaceholder,
              )}
              aria-hidden
            />
          )}
        </button>
        {canTriggerPlayback ? (
          <button
            type="button"
            className={classNames(
              tracklistStyles.trackMainButton,
              styles.trackPlayButton,
            )}
            onClick={handlePlaybackControl}
            aria-current={isActiveInPlayback ? "true" : undefined}
          >
            <span
              className={classNames(
                tracklistStyles.trackTitleStack,
                styles.trackTitleLayout,
              )}
            >
              <span
                className={classNames(
                  tracklistStyles.trackTitleText,
                  styles.trackTitlePrimary,
                )}
              >
                {trackLabel}
              </span>
              {track.artist || metaLine ? (
                <span className={styles.trackMetaGroup}>
                  {track.artist ? (
                    <span className={tracklistStyles.trackCredits}>
                      {track.artist}
                    </span>
                  ) : null}
                  {metaLine ? (
                    <span className={styles.trackReleaseMeta}>{metaLine}</span>
                  ) : null}
                </span>
              ) : null}
            </span>
          </button>
        ) : (
          <div
            className={classNames(
              tracklistStyles.trackMainButton,
              styles.trackPlayButton,
              styles.trackMainStatic,
            )}
          >
            <span
              className={classNames(
                tracklistStyles.trackTitleStack,
                styles.trackTitleLayout,
              )}
            >
              <span
                className={classNames(
                  tracklistStyles.trackTitleText,
                  styles.trackTitlePrimary,
                )}
              >
                {trackLabel}
              </span>
              {track.artist || metaLine ? (
                <span className={styles.trackMetaGroup}>
                  {track.artist ? (
                    <span className={tracklistStyles.trackCredits}>
                      {track.artist}
                    </span>
                  ) : null}
                  {metaLine ? (
                    <span className={styles.trackReleaseMeta}>{metaLine}</span>
                  ) : null}
                </span>
              ) : null}
            </span>
          </div>
        )}
        <div className={tracklistStyles.trackTrailing}>
          {trackDuration ? (
            <span className={tracklistStyles.trackDuration}>
              {trackDuration}
            </span>
          ) : null}
          <div className={styles.trailingActions}>
            {track.youtube_id ? (
              <button
                type="button"
                className={classNames(
                  textActionStyles.muted,
                  styles.reportWrongVideoButton,
                )}
                onClick={handleReportWrongVideo}
                data-testid="fmdPublicPlaylistTrackReportWrongVideo"
                title={REPORT_WRONG_PUBLIC_PLAYBACK_VIDEO_ARIA_LABEL}
              >
                {REPORT_WRONG_PUBLIC_PLAYBACK_VIDEO_BUTTON_LABEL}
              </button>
            ) : null}
            {canTriggerPlayback ? (
              <button
                type="button"
                className={classNames(
                  focusRingStyles.focusring,
                  styles.playbackControlButton,
                )}
                onClick={handlePlaybackControl}
                aria-label={playbackControlLabel}
                data-testid="fmdPublicPlaylistTrackPlaybackControl"
              >
                {playbackControlIcon}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  );
};
