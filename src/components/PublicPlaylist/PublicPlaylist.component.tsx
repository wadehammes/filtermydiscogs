"use client";

import classNames from "classnames";
import { useCallback, useMemo } from "react";
import Button from "src/components/Button/Button.component";
import { PageLoader } from "src/components/PageLoader/PageLoader.component";
import { PlaybackScrollSpacer } from "src/components/PlaybackScrollSpacer/PlaybackScrollSpacer.component";
import { PublicPlaylistSummaryHero } from "src/components/PublicPlaylist/PublicPlaylistSummaryHero.component";
import { PublicPlaylistTrackItem } from "src/components/PublicPlaylistTrackItem/PublicPlaylistTrackItem.component";
import { PublicReleaseModal } from "src/components/PublicReleaseModal/PublicReleaseModal.component";
import { PublicShareMarketingSection } from "src/components/PublicShareMarketingSection/PublicShareMarketingSection.component";
import { PublicSharePlaybackShell } from "src/components/PublicSharePlaybackShell/PublicSharePlaybackShell.component";
import { PublicShareUnavailablePage } from "src/components/PublicShareUnavailable/PublicShareUnavailablePage.component";
import tracklistStyles from "src/components/ReleaseTracklist/ReleaseTracklist.module.css";
import { PUBLIC_SHARED_PLAYLIST_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { useAuth } from "src/context/auth.context";
import { useRegisterPlaybackReleaseClick } from "src/context/playbackReleaseClick.context";
import { usePublicPlaylistQuery } from "src/hooks/queries/usePublicPlaylistQuery";
import { usePlaylistPlayback } from "src/hooks/usePlaylistPlayback.hook";
import { usePublicPlaylistReleases } from "src/hooks/usePublicPlaylistReleases.hook";
import { useRecordPublicPlaylistView } from "src/hooks/useRecordPublicPlaylistView.hook";
import { usePublicSelectedReleaseModal } from "src/hooks/useSelectedReleaseModal.hook";
import PlayIcon from "src/styles/icons/play-thin.svg";
import type {
  PlaylistTrackRow,
  PublicPlaylistResponse,
} from "src/types/playlist.types";
import {
  buildPublicPlaylistSeoSummary,
  discogsReleasesForPublicPlaylistSeo,
  type PublicPlaylistSeoSummary,
} from "src/utils/buildPublicPlaylistFacetSummary";
import { formatDate } from "src/utils/dateHelpers";
import { writeLastPlayedPlaylistId } from "src/utils/lastPlayedPlaylistStorage";
import { PLAYLIST_HERO_MOSAIC_MAX_TILES } from "src/utils/playlistMosaic";
import { orderPlaylistTracks } from "src/utils/playlistPlayback";
import { formatPlaylistTracksTotalDuration } from "src/utils/playlistTrackDisplay";
import { resolvePublicPlaylistHeroThumbUrls } from "src/utils/publicPlaylistHeroThumbUrls";
import styles from "./PublicPlaylist.module.css";
import { PublicPlaylistFacetSeo } from "./PublicPlaylistFacetSeo.component";

interface PublicPlaylistClientProps {
  playlistId: string;
  initialPublicPlaylist?: PublicPlaylistResponse;
  seoSummary?: PublicPlaylistSeoSummary;
}

export const PublicPlaylistClient = ({
  playlistId,
  initialPublicPlaylist,
  seoSummary: initialSeoSummary,
}: PublicPlaylistClientProps) => {
  const { data, isPending, isError } = usePublicPlaylistQuery({
    playlistId,
    ...(initialPublicPlaylist !== undefined ? { initialPublicPlaylist } : {}),
  });

  const orderedTracks = useMemo(
    () => orderPlaylistTracks(data?.tracks ?? []),
    [data?.tracks],
  );

  const seoSummary = useMemo(() => {
    if (!data || orderedTracks.length === 0) {
      return undefined;
    }

    return buildPublicPlaylistSeoSummary({
      totalTrackCount: orderedTracks.length,
      releases: discogsReleasesForPublicPlaylistSeo(
        orderedTracks,
        data.releases,
      ),
    });
  }, [data, orderedTracks]);

  const resolvedSeoSummary = seoSummary ?? initialSeoSummary;

  const apiReleases = useMemo(() => data?.releases ?? [], [data?.releases]);

  const { releases, releaseByInstanceId, trackDurationByTrackKey } =
    usePublicPlaylistReleases({
      tracks: orderedTracks,
      apiReleases,
    });

  const playbackReleases = apiReleases;

  const coverThumbUrls = useMemo(
    () =>
      resolvePublicPlaylistHeroThumbUrls({
        tracks: orderedTracks,
        releaseByInstanceId,
        maxTiles: PLAYLIST_HERO_MOSAIC_MAX_TILES,
        ...(data?.mosaicThumbUrls !== undefined
          ? { mosaicThumbUrls: data.mosaicThumbUrls }
          : {}),
      }),
    [orderedTracks, releaseByInstanceId, data?.mosaicThumbUrls],
  );

  const { selectedRelease, handleReleaseClick, handleCloseModal } =
    usePublicSelectedReleaseModal({ fallbackReleases: releases });

  useRegisterPlaybackReleaseClick(handleReleaseClick);

  useRecordPublicPlaylistView(playlistId, Boolean(data));

  const { playPlaylistTrack, playPlaylistTracks, warmPlaylistTrackPlayback } =
    usePlaylistPlayback({
      releases: playbackReleases,
      publicEngagementPlaylistId: playlistId,
    });

  const {
    state: { userId },
  } = useAuth();

  const handlePlayAll = useCallback(() => {
    if (orderedTracks.length === 0) {
      return;
    }

    if (userId) {
      writeLastPlayedPlaylistId(userId, playlistId);
    }

    playPlaylistTracks(orderedTracks);
  }, [orderedTracks, playPlaylistTracks, playlistId, userId]);

  const handlePlayTrack = useCallback(
    (track: PlaylistTrackRow) => {
      if (userId) {
        writeLastPlayedPlaylistId(userId, playlistId);
      }

      playPlaylistTrack(track, orderedTracks);
    },
    [orderedTracks, playPlaylistTrack, playlistId, userId],
  );

  if (isPending && !data && initialPublicPlaylist === undefined) {
    return (
      <main
        aria-busy="true"
        data-testid="fmdPublicPlaylist"
        aria-label={PUBLIC_SHARED_PLAYLIST_MAIN_LABEL}
      >
        <div className={styles.container}>
          <div className={styles.content}>
            <PageLoader message="Loading playlist..." />
          </div>
        </div>
      </main>
    );
  }

  if (isError || !data) {
    return <PublicShareUnavailablePage kind="playlist" />;
  }

  const { playlist } = data;
  const resolvedShareStats = data.shareStats;
  const trackCount = orderedTracks.length;
  const facetSeoAside =
    resolvedSeoSummary !== undefined ? (
      <PublicPlaylistFacetSeo
        className={styles.facetSeoDesktop}
        headingId={`public-playlist-facet-${playlistId}-aside`}
        intro={resolvedSeoSummary.intro}
        facetKeywords={resolvedSeoSummary.facetKeywords}
      />
    ) : null;

  const facetSeoBelowTracklist =
    resolvedSeoSummary !== undefined ? (
      <PublicPlaylistFacetSeo
        className={styles.facetSeoMobile}
        headingId={`public-playlist-facet-${playlistId}-tracklist`}
        intro={resolvedSeoSummary.intro}
        facetKeywords={resolvedSeoSummary.facetKeywords}
      />
    ) : null;

  const totalDurationLabel = formatPlaylistTracksTotalDuration({
    tracks: orderedTracks,
    durationByTrackKey: trackDurationByTrackKey,
  });

  const heroMetaParts = [
    playlist.username ? `By ${playlist.username}` : null,
    `${trackCount} track${trackCount !== 1 ? "s" : ""}`,
    totalDurationLabel,
    playlist.updated_at
      ? `Updated ${formatDate(String(playlist.updated_at))}`
      : null,
  ].filter(Boolean);

  return (
    <main
      data-testid="fmdPublicPlaylist"
      aria-label={PUBLIC_SHARED_PLAYLIST_MAIN_LABEL}
    >
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.publicShareStack}>
            <section className={styles.playlistWorkspace}>
              <PublicPlaylistSummaryHero
                className={styles.playlistAside}
                title={playlist.name}
                coverThumbUrls={coverThumbUrls}
                coverLabel={`${playlist.name} cover art collage`}
                metaLine={heroMetaParts.join(" · ")}
                shareStats={resolvedShareStats}
                publicDescription={playlist.publicDescription}
                actions={
                  <Button
                    variant="primary"
                    size="md"
                    className={styles.playButton}
                    onPress={handlePlayAll}
                    disabled={trackCount === 0}
                  >
                    <span className={styles.playButtonIcon} aria-hidden>
                      <PlayIcon />
                    </span>
                    Play All
                  </Button>
                }
                belowActions={facetSeoAside}
              />

              <div className={styles.playlistMain}>
                {orderedTracks.length > 0 ? (
                  <ul
                    className={classNames(
                      tracklistStyles.tracklist,
                      styles.tracklistPanel,
                    )}
                    aria-label={`${playlist.name} tracklist`}
                  >
                    {orderedTracks.map((track, trackIndex) => (
                      <PublicPlaylistTrackItem
                        key={track.track_key}
                        playlistId={playlist.id}
                        index={trackIndex + 1}
                        track={track}
                        release={
                          releaseByInstanceId.get(String(track.instance_id)) ??
                          null
                        }
                        onReleaseClick={handleReleaseClick}
                        onPlayTrack={handlePlayTrack}
                        onWarmPlaylistTrackPlayback={warmPlaylistTrackPlayback}
                        trackDuration={
                          trackDurationByTrackKey.get(track.track_key) ?? null
                        }
                      />
                    ))}
                  </ul>
                ) : (
                  <p className={styles.text}>This playlist is empty.</p>
                )}
                {facetSeoBelowTracklist}
              </div>
            </section>

            <PublicShareMarketingSection />
          </div>

          <PlaybackScrollSpacer />
        </div>
      </div>
      <PublicReleaseModal
        isOpen={selectedRelease !== null}
        release={selectedRelease}
        onClose={handleCloseModal}
      />
    </main>
  );
};

export const PublicPlaylistRouteLoading = () => (
  <main
    aria-busy="true"
    aria-live="polite"
    data-testid="fmdPublicPlaylistLoading"
    aria-label={PUBLIC_SHARED_PLAYLIST_MAIN_LABEL}
  >
    <PublicSharePlaybackShell>
      <div className={styles.container}>
        <div className={styles.content}>
          <PageLoader message="Loading playlist..." />
        </div>
      </div>
    </PublicSharePlaybackShell>
  </main>
);

export const PublicPlaylistPage = ({
  playlistId,
  initialPublicPlaylist,
  seoSummary,
}: PublicPlaylistClientProps) => (
  <PublicSharePlaybackShell>
    <PublicPlaylistClient
      playlistId={playlistId}
      {...(initialPublicPlaylist !== undefined
        ? { initialPublicPlaylist }
        : {})}
      {...(seoSummary !== undefined ? { seoSummary } : {})}
    />
  </PublicSharePlaybackShell>
);
