import type { UserTrackYoutubeOverrideBody } from "src/lib/validation/userTrack.schemas";
import type { PlaylistTrackRow } from "src/types/playlist.types";
import { definedProps } from "src/utils/definedProps";

export const buildUserTrackYoutubeOverrideBodyFromPlaylistTrack = (
  track: PlaylistTrackRow,
  youtubeId: string | null,
  youtubeIdUserSet: boolean,
): UserTrackYoutubeOverrideBody => ({
  track_key: track.track_key,
  track_title: track.track_title,
  track_position: track.track_position,
  instance_id: String(track.instance_id),
  youtube_id: youtubeId,
  youtube_id_user_set: youtubeIdUserSet,
  ...definedProps({
    artist: track.artist?.trim() || undefined,
    release_title: track.release_title?.trim() || undefined,
  }),
});

export const resolveYoutubeIdToSyncOnPlaylistPlay = (
  row: Pick<PlaylistTrackRow, "youtube_id" | "youtube_id_user_set">,
  discogsEmbedVideoId: string | null | undefined,
): string | null => {
  if (row.youtube_id_user_set) {
    return null;
  }

  const discogs = discogsEmbedVideoId?.trim() || null;

  if (!discogs) {
    return null;
  }

  const current = row.youtube_id?.trim() || null;

  if (current === discogs) {
    return null;
  }

  return discogs;
};

export const resolvePlaylistTrackQueueYoutubeVideoId = (
  row: Pick<PlaylistTrackRow, "youtube_id" | "youtube_id_user_set">,
  discogsEmbedVideoId: string | null | undefined,
): string | undefined => {
  const rowId = row.youtube_id?.trim() || null;

  if (row.youtube_id_user_set && rowId) {
    return rowId;
  }

  const syncId = resolveYoutubeIdToSyncOnPlaylistPlay(row, discogsEmbedVideoId);

  if (syncId) {
    return syncId;
  }

  if (rowId) {
    return rowId;
  }

  const discogs = discogsEmbedVideoId?.trim() || null;

  return discogs || undefined;
};
