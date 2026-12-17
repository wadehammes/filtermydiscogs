import { cacheLife, cacheTag } from "next/cache";
import { isE2eMockYoutubeEmbedEnabled } from "src/constants/e2ePlayback.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_ID } from "src/constants/publicPlaylist.constants";
import { isValidCrateId } from "src/lib/crate-id";
import { readRuntimeDatabaseUrlFromEnv } from "src/lib/databaseUrlEnv";
import { orm } from "src/lib/db";
import { loadPublicPlaylist } from "src/lib/public-playlist-load.server";
import { findPublicPlaylistSummaryById } from "src/lib/public-playlist-query.server";
import { publicPlaylistCacheTag } from "src/lib/public-share-cache.server";
import { listCanonicalOwnerPublicPlaylistSeedIds } from "src/lib/public-share-canonical-owner.server";
import { reportInfrastructureFailure } from "src/lib/sentry/reportInfrastructureFailure";
import type { PublicPlaylistResponse } from "src/types/playlist.types";
import { PLAYLIST_HERO_MOSAIC_MAX_TILES } from "src/utils/playlistMosaic";
export const PUBLIC_PLAYLIST_BUILD_PRERENDER_LIMIT = 25;
const listE2ePublicPlaylistStaticParamIds = (): string[] =>
  isE2eMockYoutubeEmbedEnabled() ||
  process.env.NEXT_PHASE === "phase-production-build"
    ? [LOGIN_DEMO_PUBLIC_PLAYLIST_ID]
    : [];

const listCanonicalOwnerPlaylistSeedIdsForStaticParams = async (): Promise<
  string[]
> => {
  if (!readRuntimeDatabaseUrlFromEnv()) {
    return [];
  }

  try {
    return await listCanonicalOwnerPublicPlaylistSeedIds();
  } catch (error) {
    console.error(
      "Failed to load canonical owner playlist seeds for static params:",
      error,
    );
    reportInfrastructureFailure("public_playlist", error, {
      operation: "static_param_canonical_owner_playlist_seeds",
    });
    return [];
  }
};

export const listPublicPlaylistStaticParamFallbackIds = async (): Promise<
  string[]
> => {
  const demoIds = listE2ePublicPlaylistStaticParamIds();
  const ownerSeedIds = await listCanonicalOwnerPlaylistSeedIdsForStaticParams();

  const merged = [
    ...demoIds,
    ...ownerSeedIds.filter((id) => !demoIds.includes(id)),
  ];

  return merged;
};

export const mergePublicPlaylistStaticParamIds = async (
  ids: string[],
  limit: number,
): Promise<string[]> => {
  const fallbacks = await listPublicPlaylistStaticParamFallbackIds();
  const merged = [...fallbacks, ...ids.filter((id) => !fallbacks.includes(id))];
  return merged.slice(0, Math.max(limit, fallbacks.length));
};
const listRecentPublicPlaylistIds = async (
  limit: number,
): Promise<string[]> => {
  const rows = await orm.Playlists.where({ private: false })
    .select("id")
    .orderBy((playlist) => playlist.updatedAt.desc())
    .limit(limit)
    .all();
  return rows.map((row) => row.id);
};
export const getPublicPlaylistIdsForStaticGeneration = async (
  limit = PUBLIC_PLAYLIST_BUILD_PRERENDER_LIMIT,
): Promise<string[]> => {
  if (!readRuntimeDatabaseUrlFromEnv()) {
    return await listPublicPlaylistStaticParamFallbackIds();
  }
  try {
    const ids = await listRecentPublicPlaylistIds(limit);
    return await mergePublicPlaylistStaticParamIds(ids, limit);
  } catch (error) {
    console.error(
      "Failed to list public playlists for static generation:",
      error,
    );
    reportInfrastructureFailure("public_playlist", error, {
      operation: "static_generation",
    });

    const fallbacks = await listPublicPlaylistStaticParamFallbackIds();

    if (fallbacks.length > 0) {
      return fallbacks;
    }

    return listE2ePublicPlaylistStaticParamIds();
  }
};
export const getPublicPlaylistForOg = async (
  playlistId: string,
): Promise<{
  name: string;
  username: string | null;
  coverThumbUrls: string[];
  trackCount: number;
  updatedAt: string;
} | null> => {
  if (!isValidCrateId(playlistId)) {
    return null;
  }
  if (!readRuntimeDatabaseUrlFromEnv()) {
    return null;
  }
  const payload = await loadPublicPlaylist(playlistId, {
    discogsHydration: "snapshotsOnly",
  });
  if (!payload) {
    return null;
  }
  return {
    name: payload.playlist.name,
    username: payload.playlist.username,
    coverThumbUrls: payload.mosaicThumbUrls.slice(
      0,
      PLAYLIST_HERO_MOSAIC_MAX_TILES,
    ),
    trackCount: payload.tracks.length,
    updatedAt: payload.playlist.updated_at,
  };
};
export const getPublicPlaylistMetadataForPage = async (
  playlistId: string,
): Promise<{
  playlist: {
    name: string;
    username: string | null;
    publicDescription: string | null;
  };
  trackCount: number;
} | null> => {
  "use cache: remote";

  cacheLife({
    revalidate: 300,
  });
  cacheTag(publicPlaylistCacheTag(playlistId));
  try {
    if (!isValidCrateId(playlistId)) {
      return null;
    }
    if (!readRuntimeDatabaseUrlFromEnv()) {
      return null;
    }
    const summary = await findPublicPlaylistSummaryById(playlistId);
    if (!summary) {
      return null;
    }
    return {
      playlist: {
        name: summary.name,
        username: summary.username,
        publicDescription: summary.publicDescription,
      },
      trackCount: summary.trackCount,
    };
  } catch (error) {
    console.error(
      `Failed to load public playlist metadata for ${playlistId}:`,
      error,
    );
    reportInfrastructureFailure("public_playlist", error, {
      operation: "metadata_for_page",
      playlistId,
    });
    return null;
  }
};
export const getPublicPlaylistForPage = async (
  playlistId: string,
): Promise<PublicPlaylistResponse | null> => {
  "use cache: remote";

  cacheLife({
    revalidate: 300,
  });
  cacheTag(publicPlaylistCacheTag(playlistId));
  try {
    if (!isValidCrateId(playlistId)) {
      return null;
    }
    if (!readRuntimeDatabaseUrlFromEnv()) {
      return null;
    }
    const payload = await loadPublicPlaylist(playlistId, {
      discogsHydration: "snapshotsOnly",
    });
    if (!payload) {
      return null;
    }
    return {
      ...payload,
      tracks: payload.tracks.map((track) => ({
        ...track,
        viewerVote: track.viewerVote ?? null,
      })),
    };
  } catch (error) {
    console.error(
      `Failed to load public playlist for page ${playlistId}:`,
      error,
    );
    reportInfrastructureFailure("public_playlist", error, {
      operation: "page_payload",
      playlistId,
    });
    return null;
  }
};
