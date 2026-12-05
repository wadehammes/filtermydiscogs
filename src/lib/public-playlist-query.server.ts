import { and } from "@prisma/orm-postgres/orm-client";
import { countRows, orm } from "src/lib/db";

export type PublicPlaylistRow = {
  user_id: number;
  id: string;
  name: string;
  username: string | null;
  private: boolean;
  public_view_count: number;
  public_play_count: number;
  public_description: string | null;
  created_at: Date;
  updated_at: Date;
};

const mapPublicPlaylistRow = (row: {
  userId: number;
  id: string;
  name: string;
  username: string | null;
  private: boolean;
  publicViewCount: number;
  publicPlayCount: number;
  publicDescription: string | null;
  createdAt: string;
  updatedAt: string;
}): PublicPlaylistRow => ({
  user_id: row.userId,
  id: row.id,
  name: row.name,
  username: row.username,
  private: row.private,
  public_view_count: row.publicViewCount,
  public_play_count: row.publicPlayCount,
  public_description: row.publicDescription,
  created_at: new Date(row.createdAt),
  updated_at: new Date(row.updatedAt),
});

export const findPublicPlaylistById = async (
  playlistId: string,
): Promise<PublicPlaylistRow | null> => {
  const playlists = await orm.Playlists.where((playlist) =>
    and(playlist.id.eq(playlistId), playlist.private.eq(false)),
  )
    .select(
      "userId",
      "id",
      "name",
      "username",
      "private",
      "publicViewCount",
      "publicPlayCount",
      "publicDescription",
      "createdAt",
      "updatedAt",
    )
    .orderBy((playlist) => playlist.updatedAt.desc())
    .limit(2)
    .all();

  if (playlists.length > 1) {
    console.warn(
      JSON.stringify({
        event: "public_playlist_ambiguous_id",
        playlistId,
        matchCount: playlists.length,
      }),
    );
  }

  const playlist = playlists[0];

  return playlist ? mapPublicPlaylistRow(playlist) : null;
};

export const findPublicPlaylistSummaryById = async (
  playlistId: string,
): Promise<{
  name: string;
  username: string | null;
  publicDescription: string | null;
  trackCount: number;
} | null> => {
  const playlist = await findPublicPlaylistById(playlistId);

  if (!playlist) {
    return null;
  }

  const trackCount = await countRows(
    orm.PlaylistTracks.where({
      userId: playlist.user_id,
      playlistId: playlist.id,
    }),
  );

  return {
    name: playlist.name,
    username: playlist.username,
    publicDescription: playlist.public_description,
    trackCount,
  };
};
