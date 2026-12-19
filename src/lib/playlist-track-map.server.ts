import type { PlaylistTrackRow } from "src/types/playlist.types";

export const mapPlaylistTrackRow = (row: {
  sortOrder: number;
  trackKey: string;
  userTrack: {
    trackTitle: string;
    trackPosition: string;
    instanceId: string;
    artist: string | null;
    releaseTitle: string | null;
    youtubeId: string | null;
    youtubeIdUserSet: boolean;
    discogsReleaseId: number | null;
  } | null;
}): PlaylistTrackRow => {
  if (row.userTrack == null) {
    throw new Error(`Playlist track ${row.trackKey} is missing user metadata`);
  }

  return {
    track_key: row.trackKey,
    sort_order: row.sortOrder,
    track_title: row.userTrack.trackTitle,
    track_position: row.userTrack.trackPosition,
    instance_id: row.userTrack.instanceId,
    artist: row.userTrack.artist,
    release_title: row.userTrack.releaseTitle,
    youtube_id: row.userTrack.youtubeId,
    youtube_id_user_set: row.userTrack.youtubeIdUserSet,
    discogs_release_id: row.userTrack.discogsReleaseId,
  };
};
