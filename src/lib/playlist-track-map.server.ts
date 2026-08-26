import type { PlaylistTrackRow } from "src/types/playlist.types";

export const mapPlaylistTrackRow = (row: {
  sortOrder: number;
  trackKey: string;
  upCount: number;
  downCount: number;
  userTrack: {
    trackTitle: string;
    trackPosition: string;
    instanceId: string;
    artist: string | null;
    releaseTitle: string | null;
    youtubeId: string | null;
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
    discogs_release_id: row.userTrack.discogsReleaseId,
    upCount: row.upCount ?? 0,
    downCount: row.downCount ?? 0,
  };
};
