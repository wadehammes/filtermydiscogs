import { orm, ormTimestamp } from "src/lib/db";
import { isPublicPlaylistOwnerViewer } from "src/lib/playlist-public-viewer.server";
import { findPublicPlaylistById } from "src/lib/public-playlist-query.server";
import type { PublicPlaylistShareStats } from "src/types/playlist.types";

export const mapPlaylistEngagementCounts = (row: {
  public_view_count?: number;
  public_play_count?: number;
  publicViewCount?: number;
  publicPlayCount?: number;
}): PublicPlaylistShareStats => ({
  publicViewCount: row.publicViewCount ?? row.public_view_count ?? 0,
  publicPlayCount: row.publicPlayCount ?? row.public_play_count ?? 0,
});

type PublicEngagementField = "publicViewCount" | "publicPlayCount";

const recordPublicPlaylistEngagement = async (
  playlistId: string,
  field: PublicEngagementField,
  viewerUserId?: number | null,
): Promise<PublicPlaylistShareStats | null> => {
  const playlist = await findPublicPlaylistById(playlistId);

  if (!playlist) {
    return null;
  }

  if (isPublicPlaylistOwnerViewer(playlist.user_id, viewerUserId)) {
    return mapPlaylistEngagementCounts(playlist);
  }

  const nextViewCount =
    field === "publicViewCount"
      ? playlist.public_view_count + 1
      : playlist.public_view_count;
  const nextPlayCount =
    field === "publicPlayCount"
      ? playlist.public_play_count + 1
      : playlist.public_play_count;

  await orm.Playlists.where({
    userId: playlist.user_id,
    id: playlist.id,
  }).updateFirst({
    publicViewCount: nextViewCount,
    publicPlayCount: nextPlayCount,
    updatedAt: ormTimestamp(new Date()),
  });

  return mapPlaylistEngagementCounts({
    publicViewCount: nextViewCount,
    publicPlayCount: nextPlayCount,
  });
};

export const getPublicPlaylistShareStats = async (
  playlistId: string,
): Promise<PublicPlaylistShareStats | null> => {
  const playlist = await findPublicPlaylistById(playlistId);

  if (!playlist) {
    return null;
  }

  return mapPlaylistEngagementCounts(playlist);
};

export const recordPublicPlaylistView = (
  playlistId: string,
  viewerUserId?: number | null,
): Promise<PublicPlaylistShareStats | null> =>
  recordPublicPlaylistEngagement(playlistId, "publicViewCount", viewerUserId);

export const recordPublicPlaylistPlay = (
  playlistId: string,
  viewerUserId?: number | null,
): Promise<PublicPlaylistShareStats | null> =>
  recordPublicPlaylistEngagement(playlistId, "publicPlayCount", viewerUserId);
