import { cacheLife } from "next/cache";
import { PUBLIC_SHARE_CANONICAL_OWNER_USERNAME } from "src/constants/publicShare.constants";
import { readRuntimeDatabaseUrlFromEnv } from "src/lib/databaseUrlEnv";
import { orm } from "src/lib/db";
import { reportInfrastructureFailure } from "src/lib/sentry/reportInfrastructureFailure";

const resolveCanonicalOwnerDiscogsUserId = async (): Promise<number | null> => {
  const owner = await orm.Users.where({
    username: PUBLIC_SHARE_CANONICAL_OWNER_USERNAME,
  })
    .select("discogsUserId")
    .limit(1)
    .first();

  return owner?.discogsUserId ?? null;
};

const findLatestPublicCrateIdForCanonicalOwner = async (): Promise<
  string | null
> => {
  "use cache: remote";

  cacheLife({
    revalidate: 300,
  });

  if (!readRuntimeDatabaseUrlFromEnv()) {
    return null;
  }

  const ownerUserId = await resolveCanonicalOwnerDiscogsUserId();

  if (ownerUserId === null) {
    return null;
  }

  const crate = await orm.Crates.where({
    userId: ownerUserId,
    private: false,
  })
    .select("id")
    .orderBy((row) => row.updatedAt.desc())
    .limit(1)
    .first();

  return crate?.id ?? null;
};

const findLatestPublicPlaylistIdForCanonicalOwner = async (): Promise<
  string | null
> => {
  "use cache: remote";

  cacheLife({
    revalidate: 300,
  });

  if (!readRuntimeDatabaseUrlFromEnv()) {
    return null;
  }

  const ownerUserId = await resolveCanonicalOwnerDiscogsUserId();

  if (ownerUserId === null) {
    return null;
  }

  const playlist = await orm.Playlists.where({
    userId: ownerUserId,
    private: false,
  })
    .select("id")
    .orderBy((row) => row.updatedAt.desc())
    .limit(1)
    .first();

  return playlist?.id ?? null;
};

export const listCanonicalOwnerPublicCrateSeedIds = async (): Promise<
  string[]
> => {
  try {
    const crateId = await findLatestPublicCrateIdForCanonicalOwner();

    return crateId ? [crateId] : [];
  } catch (error) {
    console.error(
      "Failed to resolve canonical owner public crate seed ids:",
      error,
    );
    reportInfrastructureFailure("public_crate", error, {
      operation: "canonical_owner_crate_seed_ids",
    });
    return [];
  }
};

export const listCanonicalOwnerPublicPlaylistSeedIds = async (): Promise<
  string[]
> => {
  try {
    const playlistId = await findLatestPublicPlaylistIdForCanonicalOwner();

    return playlistId ? [playlistId] : [];
  } catch (error) {
    console.error(
      "Failed to resolve canonical owner public playlist seed ids:",
      error,
    );
    reportInfrastructureFailure("public_playlist", error, {
      operation: "canonical_owner_playlist_seed_ids",
    });
    return [];
  }
};
