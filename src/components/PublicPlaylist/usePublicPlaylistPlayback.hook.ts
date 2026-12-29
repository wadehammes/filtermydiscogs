"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { useReleasePlaybackActions } from "src/context/releasePlayback.context";
import { useRecordPublicPlaylistPlayMutation } from "src/hooks/mutations/usePublicPlaylistEngagementMutations";
import { setPlaybackPublicEngagementPlaylistId } from "src/lib/sentry/playbackPublicEngagementPlaylistId.client";
import type { DiscogsRelease } from "src/types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import { definedProps } from "src/utils/definedProps";
import {
  mapPublicPlaylistClickedRowPlayback,
  mapPublicPlaylistPlayAllPlayback,
  type PublicPlaylistClickedRowPlayback,
} from "src/utils/mapPublicPlaylistClickedRowPlayback";
import { prefetchDiscogsReleaseQuery } from "src/utils/prefetchDiscogsReleaseQuery";
import { findReleaseByInstanceId } from "src/utils/releaseNotes";
import { toast } from "src/utils/toast";

const PUBLIC_PLAYLIST_TRACK_UNAVAILABLE_TOAST =
  "This track is not available to play from this playlist.";

export type UsePublicPlaylistPlaybackParams = {
  playlistId: string;
  orderedTracks: PlaylistTrackRow[];
  releases: DiscogsRelease[];
};

export const usePublicPlaylistPlayback = ({
  playlistId,
  orderedTracks,
  releases,
}: UsePublicPlaylistPlaybackParams) => {
  const { startPlayback } = useReleasePlaybackActions();
  const queryClient = useQueryClient();
  const { mutate: recordPublicPlaylistPlay } =
    useRecordPublicPlaylistPlayMutation();

  useEffect(() => {
    setPlaybackPublicEngagementPlaylistId(playlistId);

    return () => {
      setPlaybackPublicEngagementPlaylistId(null);
    };
  }, [playlistId]);

  const startMappedPlayback = useCallback(
    (mapped: PublicPlaylistClickedRowPlayback) => {
      startPlayback({
        release: mapped.startItem.release,
        trackPosition: mapped.startItem.trackPosition,
        trackTitle: mapped.startItem.trackTitle,
        startQueueItem: mapped.startItem,
        upcomingQueue: mapped.upcomingQueue,
        rebuildAlbumQueue: false,
        playbackSurface: "public_playlist",
        ...definedProps({
          artist: mapped.startItem.artist,
          releaseTitle: mapped.startItem.releaseTitle,
          youtubeVideoId: mapped.startItem.youtubeVideoId,
        }),
      });
      recordPublicPlaylistPlay(playlistId);
    },
    [playlistId, recordPublicPlaylistPlay, startPlayback],
  );

  const playTrack = useCallback(
    (track: PlaylistTrackRow) => {
      const mapped = mapPublicPlaylistClickedRowPlayback({
        orderedTracks,
        clickedTrackKey: track.track_key,
        releases,
      });

      if (!mapped) {
        toast.error(PUBLIC_PLAYLIST_TRACK_UNAVAILABLE_TOAST);
        return;
      }

      startMappedPlayback(mapped);
    },
    [orderedTracks, releases, startMappedPlayback],
  );

  const playAll = useCallback(() => {
    const mapped = mapPublicPlaylistPlayAllPlayback({
      orderedTracks,
      releases,
    });

    if (!mapped) {
      toast.error(PUBLIC_PLAYLIST_TRACK_UNAVAILABLE_TOAST);
      return;
    }

    startMappedPlayback(mapped);
  }, [orderedTracks, releases, startMappedPlayback]);

  const warmTrack = useCallback(
    (track: PlaylistTrackRow) => {
      const release = findReleaseByInstanceId(releases, track.instance_id);

      if (!release) {
        return;
      }

      prefetchDiscogsReleaseQuery(queryClient, release, { publicShare: true });
    },
    [queryClient, releases],
  );

  return {
    playAll,
    playTrack,
    warmTrack,
  };
};
