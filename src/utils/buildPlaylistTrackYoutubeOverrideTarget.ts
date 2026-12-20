import type { QueryClient } from "@tanstack/react-query";
import type { TrackYoutubeOverrideTarget } from "src/components/TrackYoutubeOverrideDialog/TrackYoutubeOverrideDialog.component";
import { discogsReleaseQueryOptions } from "src/hooks/queries/useDiscogsReleaseQuery";
import type { DiscogsRelease } from "src/types";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import { definedProps } from "src/utils/definedProps";
import { findReleaseByInstanceId } from "src/utils/releaseNotes";
import { resolveDiscogsYoutubeVideoIdForTrackPosition } from "src/utils/trackPlaybackYoutube";

export type PlaylistTrackDiscogsEmbedKey = Pick<
  PlaylistTrackRow,
  "discogs_release_id" | "track_position"
>;

export const resolvePlaylistTrackRowForDiscogsEmbed = (
  track: Pick<
    PlaylistTrackRow,
    "discogs_release_id" | "track_position" | "instance_id"
  >,
  releases: readonly DiscogsRelease[],
): PlaylistTrackDiscogsEmbedKey => {
  const discogsReleaseId =
    track.discogs_release_id ??
    findReleaseByInstanceId(releases, track.instance_id)?.basic_information
      ?.id ??
    null;

  return {
    track_position: track.track_position,
    discogs_release_id: discogsReleaseId,
  };
};

const loadDiscogsReleaseDetailForPlaylistEmbed = async (
  queryClient: QueryClient,
  discogsReleaseId: number,
): Promise<DiscogsReleaseDetail> => {
  const cached = queryClient.getQueryData<DiscogsReleaseDetail>(
    discogsReleaseQueryOptions(String(discogsReleaseId)).queryKey,
  );

  if (cached) {
    return cached;
  }

  return queryClient.fetchQuery(
    discogsReleaseQueryOptions(String(discogsReleaseId)),
  );
};

export const createDiscogsEmbedResolver = (
  queryClient: QueryClient,
  releases: readonly DiscogsRelease[],
) => {
  const pendingDetailByReleaseId = new Map<
    string,
    Promise<DiscogsReleaseDetail>
  >();

  return async (
    track: Pick<
      PlaylistTrackRow,
      "discogs_release_id" | "track_position" | "instance_id"
    >,
  ): Promise<string | null> => {
    const rowForEmbed = resolvePlaylistTrackRowForDiscogsEmbed(track, releases);
    const discogsReleaseId = rowForEmbed.discogs_release_id;

    if (discogsReleaseId == null) {
      return null;
    }

    const cacheKey = String(discogsReleaseId);
    const existing = pendingDetailByReleaseId.get(cacheKey);
    const pendingDetail =
      existing ??
      loadDiscogsReleaseDetailForPlaylistEmbed(queryClient, discogsReleaseId);

    if (existing === undefined) {
      pendingDetailByReleaseId.set(cacheKey, pendingDetail);
    }

    const releaseDetail = await pendingDetail;

    return resolveDiscogsYoutubeVideoIdForTrackPosition({
      trackPosition: rowForEmbed.track_position,
      tracklist: releaseDetail.tracklist,
      videos: releaseDetail.videos,
    });
  };
};

export type BuildPlaylistTrackYoutubeOverrideTargetOptions = {
  discogsEmbedVideoId?: string | null;
  discogsReleaseIdForTarget?: number | null;
};

export const resolveCachedDiscogsEmbedForPlaylistTrack = (
  queryClient: QueryClient,
  track: Pick<PlaylistTrackRow, "discogs_release_id" | "track_position">,
): string | null => {
  const discogsReleaseId = track.discogs_release_id;

  if (discogsReleaseId == null) {
    return null;
  }

  const releaseDetail = queryClient.getQueryData<DiscogsReleaseDetail>(
    discogsReleaseQueryOptions(String(discogsReleaseId)).queryKey,
  );

  if (!releaseDetail) {
    return null;
  }

  return resolveDiscogsYoutubeVideoIdForTrackPosition({
    trackPosition: track.track_position,
    tracklist: releaseDetail.tracklist,
    videos: releaseDetail.videos,
  });
};

export const resolveDiscogsEmbedForPlaylistTrack = async (
  queryClient: QueryClient,
  track: Pick<PlaylistTrackRow, "discogs_release_id" | "track_position">,
): Promise<string | null> => {
  const cached = resolveCachedDiscogsEmbedForPlaylistTrack(queryClient, track);

  if (cached) {
    return cached;
  }

  const discogsReleaseId = track.discogs_release_id;

  if (discogsReleaseId == null) {
    return null;
  }

  const releaseDetail = await queryClient.fetchQuery(
    discogsReleaseQueryOptions(String(discogsReleaseId)),
  );

  return resolveDiscogsYoutubeVideoIdForTrackPosition({
    trackPosition: track.track_position,
    tracklist: releaseDetail.tracklist,
    videos: releaseDetail.videos,
  });
};

export const buildPlaylistTrackYoutubeOverrideTarget = (
  track: PlaylistTrackRow,
  options?: BuildPlaylistTrackYoutubeOverrideTargetOptions,
): TrackYoutubeOverrideTarget => {
  const trimmedYoutube = track.youtube_id?.trim() || null;
  const hasUserOverride = track.youtube_id_user_set && Boolean(trimmedYoutube);
  const discogsEmbedVideoId = options?.discogsEmbedVideoId?.trim() || null;
  const hasDefaultYoutubeEmbed =
    Boolean(discogsEmbedVideoId) && !hasUserOverride;
  const releaseTitle =
    track.release_title?.trim() || track.track_title?.trim() || "";
  const initialPreviewVideoId = hasUserOverride
    ? trimmedYoutube
    : (discogsEmbedVideoId ?? null);

  return {
    trackKey: track.track_key,
    trackPosition: track.track_position,
    trackTitle: track.track_title,
    instanceId: String(track.instance_id),
    ...definedProps({
      artist: track.artist?.trim() || undefined,
      releaseTitle: releaseTitle || undefined,
      discogsReleaseId:
        options?.discogsReleaseIdForTarget ??
        track.discogs_release_id ??
        undefined,
    }),
    initialYoutubeId: hasUserOverride ? trimmedYoutube : null,
    hasDefaultYoutubeEmbed,
    initialPreviewVideoId,
  };
};
