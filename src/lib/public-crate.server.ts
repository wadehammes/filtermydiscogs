import { cacheLife, cacheTag } from "next/cache";
import { CRATE_DETAIL_ALL_MAX } from "src/constants/crate";
import { isE2eMockYoutubeEmbedEnabled } from "src/constants/e2ePlayback.constants";
import { LOGIN_DEMO_PUBLIC_CRATE_ID } from "src/constants/publicCrate.constants";
import { isValidCrateId } from "src/lib/crate-id";
import { fetchPublicCrateCoverThumbUrls } from "src/lib/crate-preview.server";
import { readRuntimeDatabaseUrlFromEnv } from "src/lib/databaseUrlEnv";
import { countRows, orm } from "src/lib/db";
import {
  loadPublicCrate,
  mapPublicCrateHttpPayloadToClientResponse,
} from "src/lib/public-crate-load.server";
import { findPublicCrateById } from "src/lib/public-crate-query.server";
import { publicCrateCacheTag } from "src/lib/public-share-cache.server";
import { listCanonicalOwnerPublicCrateSeedIds } from "src/lib/public-share-canonical-owner.server";
import { resolvePublicShareUsername } from "src/lib/public-share-username.server";
import { reportInfrastructureFailure } from "src/lib/sentry/reportInfrastructureFailure";
import type { CrateWithReleasesResponse } from "src/types/crate.types";
import { PLAYLIST_HERO_MOSAIC_MAX_TILES } from "src/utils/playlistMosaic";

export const PUBLIC_CRATE_STATIC_PARAMS_LIMIT = 100;
export const PUBLIC_CRATE_BUILD_PRERENDER_LIMIT = 25;

const listE2ePublicCrateStaticParamIds = (): string[] =>
  isE2eMockYoutubeEmbedEnabled() ||
  process.env.NEXT_PHASE === "phase-production-build"
    ? [LOGIN_DEMO_PUBLIC_CRATE_ID]
    : [];

const listCanonicalOwnerCrateSeedIdsForStaticParams = async (): Promise<
  string[]
> => {
  if (!readRuntimeDatabaseUrlFromEnv()) {
    return [];
  }

  try {
    return await listCanonicalOwnerPublicCrateSeedIds();
  } catch (error) {
    console.error(
      "Failed to load canonical owner crate seeds for static params:",
      error,
    );
    reportInfrastructureFailure("public_crate", error, {
      operation: "static_param_canonical_owner_crate_seeds",
    });
    return [];
  }
};

export const listPublicCrateStaticParamFallbackIds = async (): Promise<
  string[]
> => {
  const demoIds = listE2ePublicCrateStaticParamIds();
  const ownerSeedIds = await listCanonicalOwnerCrateSeedIdsForStaticParams();

  const merged = [
    ...demoIds,
    ...ownerSeedIds.filter((id) => !demoIds.includes(id)),
  ];

  return merged;
};

export const mergePublicCrateStaticParamIds = async (
  ids: string[],
  limit: number,
): Promise<string[]> => {
  const fallbacks = await listPublicCrateStaticParamFallbackIds();
  const merged = [...fallbacks, ...ids.filter((id) => !fallbacks.includes(id))];
  return merged.slice(0, Math.max(limit, fallbacks.length));
};

const listRecentPublicCrateIds = async (limit: number): Promise<string[]> => {
  "use cache: remote";

  cacheLife({
    revalidate: 300,
  });

  const crates = await orm.Crates.where({ private: false })
    .select("id")
    .orderBy((crate) => crate.updatedAt.desc())
    .limit(limit)
    .all();

  return crates.map((crate) => crate.id);
};

export const getPublicCrateIdsForStaticGeneration = async (
  limit = PUBLIC_CRATE_STATIC_PARAMS_LIMIT,
): Promise<string[]> => {
  if (!readRuntimeDatabaseUrlFromEnv()) {
    return await listPublicCrateStaticParamFallbackIds();
  }

  try {
    const ids = await listRecentPublicCrateIds(limit);
    return await mergePublicCrateStaticParamIds(ids, limit);
  } catch (error) {
    console.error("Failed to list public crates for static generation:", error);
    reportInfrastructureFailure("public_crate", error, {
      operation: "static_generation_ids",
    });

    const fallbacks = await listPublicCrateStaticParamFallbackIds();

    if (fallbacks.length > 0) {
      return fallbacks;
    }

    return listE2ePublicCrateStaticParamIds();
  }
};

export const getPublicCrateForOg = async (
  crateId: string,
): Promise<{
  name: string;
  username: string | null;
  coverThumbUrls: string[];
  releaseCount: number;
  updatedAt: string;
} | null> => {
  if (!isValidCrateId(crateId)) {
    return null;
  }

  if (!readRuntimeDatabaseUrlFromEnv()) {
    return null;
  }

  const crate = await findPublicCrateById(crateId);
  if (!crate) {
    return null;
  }

  const [username, coverThumbUrls, releaseCount] = await Promise.all([
    resolvePublicShareUsername(crate.userId, crate.username),
    fetchPublicCrateCoverThumbUrls({
      userId: crate.userId,
      crateId: crate.id,
      maxThumbs: PLAYLIST_HERO_MOSAIC_MAX_TILES,
    }),
    countRows(
      orm.CrateReleases.where({
        crateId: crate.id,
        userId: crate.userId,
      }),
    ),
  ]);

  return {
    name: crate.name,
    username,
    coverThumbUrls,
    releaseCount,
    updatedAt: crate.updatedAt,
  };
};

export const getPublicCrateMetadataForPage = async (
  crateId: string,
): Promise<{
  crate: {
    name: string;
    username: string | null;
  };
  pagination: {
    total: number;
  };
} | null> => {
  "use cache: remote";

  cacheLife({
    revalidate: 300,
  });
  cacheTag(publicCrateCacheTag(crateId));

  try {
    if (!isValidCrateId(crateId)) {
      return null;
    }

    if (!readRuntimeDatabaseUrlFromEnv()) {
      return null;
    }

    const crate = await findPublicCrateById(crateId);
    if (!crate) {
      return null;
    }

    const total = await countRows(
      orm.CrateReleases.where({
        crateId: crate.id,
        userId: crate.userId,
      }),
    );

    return {
      crate: {
        name: crate.name,
        username: crate.username,
      },
      pagination: {
        total,
      },
    };
  } catch (error) {
    console.error(
      `Failed to load public crate metadata for ${crateId}:`,
      error,
    );
    reportInfrastructureFailure("public_crate", error, {
      operation: "metadata_for_page",
      crateId,
    });
    return null;
  }
};

export const getPublicCrateForPage = async (
  crateId: string,
): Promise<CrateWithReleasesResponse | null> => {
  "use cache: remote";

  cacheLife({
    revalidate: 300,
  });
  cacheTag(publicCrateCacheTag(crateId));

  try {
    if (!isValidCrateId(crateId)) {
      return null;
    }

    if (!readRuntimeDatabaseUrlFromEnv()) {
      return null;
    }

    const payload = await loadPublicCrate(crateId, {
      pagination: {
        skip: 0,
        take: CRATE_DETAIL_ALL_MAX,
        page: 1,
        pageSize: CRATE_DETAIL_ALL_MAX,
        all: true,
      },
      viewer: null,
    });

    if (!payload) {
      return null;
    }

    return mapPublicCrateHttpPayloadToClientResponse(payload);
  } catch (error) {
    console.error(`Failed to load public crate for page ${crateId}:`, error);
    reportInfrastructureFailure("public_crate", error, {
      operation: "page_payload",
      crateId,
    });
    throw error;
  }
};
