import { randomUUID } from "node:crypto";
import { db, orm, ormTimestamp } from "src/lib/db";
import { ensurePlaylistReleaseSnapshotOnTrackAdd } from "src/lib/ensure-playlist-release-snapshot-on-add.server";
import { mapPlaylistEngagementCounts } from "src/lib/playlist-engagement.server";
import { mapPlaylistTrackRow } from "src/lib/playlist-track-map.server";
import { isPrismaClientKnownRequestError } from "src/lib/prismaKnownRequestError.server";
import { reportInfrastructureFailure } from "src/lib/sentry/reportInfrastructureFailure";
import { ensureUserTrackMetadata } from "src/lib/user-track.server";
import type { AddPlaylistTrackBody } from "src/lib/validation/playlist.schemas";
import type { PlaylistDetail, PlaylistSummary } from "src/types/playlist.types";
import {
  resolveAddPlaylistTrackYoutubeIdUserSet,
  toUserTrackMetadataBodyFromAddPlaylistTrack,
} from "src/utils/addPlaylistTrackBody";
import { normalizePlaylistPublicDescriptionForStorage } from "src/utils/publicPlaylistDescription";

const toIso = (value: Date | string) =>
  typeof value === "string" ? value : value.toISOString();

type PlaylistSummaryRow = {
  id: string;
  name: string;
  private: boolean;
  publicViewCount: number;
  publicPlayCount: number;
  createdAt: string;
  updatedAt: string;
  playlistTracks: number;
  containsTrack?: boolean;
};

const mapPlaylistSummaryRow = (
  row: PlaylistSummaryRow,
  options?: { trackKey?: string },
): PlaylistSummary => {
  const engagement = mapPlaylistEngagementCounts({
    publicViewCount: row.publicViewCount,
    publicPlayCount: row.publicPlayCount,
  });
  const summary: PlaylistSummary = {
    id: row.id,
    name: row.name,
    trackCount: row.playlistTracks,
    private: row.private,
    publicViewCount: engagement.publicViewCount,
    publicPlayCount: engagement.publicPlayCount,
    created_at: toIso(row.createdAt),
    updated_at: toIso(row.updatedAt),
  };

  if (options?.trackKey) {
    return {
      ...summary,
      containsTrack: row.containsTrack ?? false,
    };
  }

  return summary;
};

export type ListPlaylistsForUserOptions = {
  trackKey?: string;
};

export const listPlaylistsForUser = async (
  userId: number,
  options?: ListPlaylistsForUserOptions,
): Promise<PlaylistSummary[]> => {
  const trackKey = options?.trackKey?.trim();

  const rows = await orm.Playlists.where({ userId })
    .include("playlistTracks", (tracks) => tracks.count())
    .orderBy((playlist) => playlist.updatedAt.desc())
    .select(
      "id",
      "name",
      "private",
      "publicViewCount",
      "publicPlayCount",
      "createdAt",
      "updatedAt",
    )
    .all();

  let playlistsContainingTrack: Set<string> | null = null;

  if (trackKey) {
    const matches = await orm.PlaylistTracks.where({ userId, trackKey })
      .select("playlistId")
      .all();
    playlistsContainingTrack = new Set(matches.map((row) => row.playlistId));
  }

  return rows.map((row) =>
    mapPlaylistSummaryRow(
      {
        ...row,
        playlistTracks: row.playlistTracks,
        ...(trackKey
          ? {
              containsTrack: playlistsContainingTrack?.has(row.id) ?? false,
            }
          : {}),
      },
      trackKey ? { trackKey } : undefined,
    ),
  );
};

export const createPlaylist = async (
  userId: number,
  name: string,
  publicDescription?: string | null,
): Promise<PlaylistSummary> => {
  const now = ormTimestamp(new Date());
  const row = await orm.Playlists.create({
    userId,
    id: randomUUID(),
    name: name.trim(),
    updatedAt: now,
    ...(publicDescription !== undefined
      ? {
          publicDescription:
            publicDescription === null
              ? null
              : normalizePlaylistPublicDescriptionForStorage(publicDescription),
        }
      : {}),
  });

  return mapPlaylistSummaryRow({
    id: row.id,
    name: row.name,
    private: row.private,
    publicViewCount: row.publicViewCount,
    publicPlayCount: row.publicPlayCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    playlistTracks: 0,
  });
};

export const getPlaylistDetail = async (
  userId: number,
  playlistId: string,
): Promise<PlaylistDetail | null> => {
  const playlist = await orm.Playlists.where({ userId, id: playlistId })
    .select(
      "id",
      "name",
      "private",
      "publicDescription",
      "publicViewCount",
      "publicPlayCount",
      "createdAt",
      "updatedAt",
    )
    .first();

  if (!playlist) {
    return null;
  }

  const trackRows = await orm.PlaylistTracks.where({ userId, playlistId })
    .include("userTrack", (userTrack) =>
      userTrack.select(
        "trackTitle",
        "trackPosition",
        "instanceId",
        "artist",
        "releaseTitle",
        "youtubeId",
        "youtubeIdUserSet",
        "discogsReleaseId",
      ),
    )
    .orderBy((track) => track.sortOrder.asc())
    .all();

  const engagement = mapPlaylistEngagementCounts({
    publicViewCount: playlist.publicViewCount,
    publicPlayCount: playlist.publicPlayCount,
  });

  return {
    id: playlist.id,
    name: playlist.name,
    private: playlist.private,
    publicDescription: playlist.publicDescription,
    publicViewCount: engagement.publicViewCount,
    publicPlayCount: engagement.publicPlayCount,
    created_at: toIso(playlist.createdAt),
    updated_at: toIso(playlist.updatedAt),
    tracks: trackRows.map(mapPlaylistTrackRow),
  };
};

export type UpdatePlaylistFields = {
  name?: string;
  private?: boolean;
  username?: string;
  publicDescription?: string | null;
};

export const updatePlaylistFields = async (
  userId: number,
  playlistId: string,
  fields: UpdatePlaylistFields,
): Promise<boolean> => {
  const data: {
    name?: string;
    private?: boolean;
    username?: string | null;
    publicDescription?: string | null;
    updatedAt?: ReturnType<typeof ormTimestamp>;
  } = {};

  if (fields.name !== undefined) {
    data.name = fields.name.trim();
  }

  if (fields.private !== undefined) {
    data.private = fields.private;
  }

  if (fields.username !== undefined) {
    data.username = fields.username.trim() || null;
  }

  if (fields.publicDescription !== undefined) {
    data.publicDescription =
      fields.publicDescription === null
        ? null
        : normalizePlaylistPublicDescriptionForStorage(
            fields.publicDescription,
          );
  }

  if (Object.keys(data).length === 0) {
    return true;
  }

  data.updatedAt = ormTimestamp(new Date());

  const updatedCount = await orm.Playlists.where({
    userId,
    id: playlistId,
  }).updateAndCount(data);

  return updatedCount > 0;
};

export const deletePlaylist = async (
  userId: number,
  playlistId: string,
): Promise<boolean> => {
  const deletedCount = await orm.Playlists.where({
    userId,
    id: playlistId,
  }).deleteAndCount();

  return deletedCount > 0;
};

export type AddTrackToPlaylistResult =
  | { created: true; sort_order: number }
  | { created: false; reason: "duplicate" }
  | { created: false; reason: "playlist_not_found" };

export const addTrackToPlaylist = async (
  userId: number,
  playlistId: string,
  body: AddPlaylistTrackBody,
): Promise<AddTrackToPlaylistResult> => {
  const metadata = toUserTrackMetadataBodyFromAddPlaylistTrack(body);
  const playlist = await orm.Playlists.where({ userId, id: playlistId })
    .select("id")
    .first();

  if (!playlist) {
    return { created: false, reason: "playlist_not_found" };
  }

  const existingUserTrack = await orm.UserTracks.where({
    userId,
    trackKey: metadata.track_key,
  })
    .select("youtubeIdUserSet")
    .first();

  const youtubeIdUserSet = resolveAddPlaylistTrackYoutubeIdUserSet(
    body,
    existingUserTrack?.youtubeIdUserSet,
  );

  await ensureUserTrackMetadata(
    userId,
    metadata,
    youtubeIdUserSet !== undefined ? { youtubeIdUserSet } : undefined,
  );

  const existing = await orm.PlaylistTracks.where({
    userId,
    playlistId,
    trackKey: metadata.track_key,
  })
    .select("trackKey")
    .first();

  if (existing) {
    return { created: false, reason: "duplicate" };
  }

  const aggregate = await orm.PlaylistTracks.where({
    userId,
    playlistId,
  }).aggregate((agg) => ({
    maxSortOrder: agg.max("sortOrder"),
  }));
  const nextSortOrder = (aggregate.maxSortOrder ?? 0) + 1;

  try {
    await orm.PlaylistTracks.create({
      userId,
      playlistId,
      trackKey: metadata.track_key,
      sortOrder: nextSortOrder,
    });

    try {
      await ensurePlaylistReleaseSnapshotOnTrackAdd({
        userId,
        playlistId,
        instanceId: metadata.instance_id,
        releaseFromRequest: body.release_snapshot,
      });
    } catch (error: unknown) {
      reportInfrastructureFailure("public_playlist", error, {
        operation: "ensure_playlist_release_snapshot_on_add",
        playlistId,
        instanceId: metadata.instance_id,
      });
    }
  } catch (error) {
    if (isPrismaClientKnownRequestError(error) && error.code === "P2002") {
      return { created: false, reason: "duplicate" };
    }
    throw error;
  }

  await orm.Playlists.where({ userId, id: playlistId }).updateFirst({
    updatedAt: ormTimestamp(new Date()),
  });

  return { created: true, sort_order: nextSortOrder };
};

export const removeTrackFromPlaylist = async (
  userId: number,
  playlistId: string,
  trackKey: string,
): Promise<boolean> => {
  const deletedCount = await orm.PlaylistTracks.where({
    userId,
    playlistId,
    trackKey,
  }).deleteAndCount();

  if (deletedCount === 0) {
    return false;
  }

  await orm.Playlists.where({ userId, id: playlistId }).updateFirst({
    updatedAt: ormTimestamp(new Date()),
  });

  return true;
};

export const reorderPlaylistTracks = async (
  userId: number,
  playlistId: string,
  trackKeysInOrder: string[],
): Promise<boolean> => {
  const playlist = await orm.Playlists.where({ userId, id: playlistId })
    .select("id")
    .first();

  if (!playlist) {
    return false;
  }

  const existing = await orm.PlaylistTracks.where({ userId, playlistId })
    .select("trackKey")
    .all();

  const existingKeys = new Set(existing.map((row) => row.trackKey));
  if (
    new Set(trackKeysInOrder).size !== trackKeysInOrder.length ||
    trackKeysInOrder.length !== existingKeys.size ||
    trackKeysInOrder.some((key) => !existingKeys.has(key))
  ) {
    return false;
  }

  const now = ormTimestamp(new Date());

  await db.transaction(async (tx) => {
    const txOrm = tx.orm.public;

    await Promise.all(
      trackKeysInOrder.map((trackKey, index) =>
        txOrm.PlaylistTracks.where({
          userId,
          playlistId,
          trackKey,
        }).updateFirst({
          sortOrder: index + 1,
        }),
      ),
    );

    await txOrm.Playlists.where({ userId, id: playlistId }).updateFirst({
      updatedAt: now,
    });
  });

  return true;
};
