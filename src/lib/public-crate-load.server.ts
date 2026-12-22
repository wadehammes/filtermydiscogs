import { findCrateReleasesForLayout } from "src/lib/crate-layout-query.server";
import { countRows, orm } from "src/lib/db";
import {
  findPublicCrateById,
  type PublicCrateRow,
} from "src/lib/public-crate-query.server";
import { resolvePublicShareUsername } from "src/lib/public-share-username.server";
import { toPublicReleaseSnapshot } from "src/lib/release-data-validation";
import type { DiscogsRelease } from "src/types";
import type {
  CrateWithReleasesResponse,
  PaginationInfo,
} from "src/types/crate.types";
import type { CrateReleaseLayoutRow } from "src/types/db.types";

export type PublicCrateViewerContext = {
  userId: number;
  username?: string | null;
};

export type LoadPublicCratePagination = {
  skip: number;
  take: number;
  page: number;
  pageSize: number;
  all: boolean;
};

export type PublicCrateHttpPayload = {
  crate: {
    id: string;
    name: string;
    username: string | null;
    is_default: boolean;
    private: boolean;
    created_at: string;
    updated_at: string;
  };
  releases: DiscogsRelease[];
  pagination: PaginationInfo;
};

const mapLayoutRowsToPublicReleases = (
  rows: CrateReleaseLayoutRow[],
): DiscogsRelease[] =>
  rows
    .map((row) => row.release_data as DiscogsRelease)
    .filter(
      (releaseData) =>
        releaseData?.instance_id && releaseData.basic_information,
    )
    .map(
      (releaseData) => toPublicReleaseSnapshot(releaseData) as DiscogsRelease,
    );

const resolvePublicCrateUsername = async ({
  crate,
  viewer,
}: {
  crate: PublicCrateRow;
  viewer: PublicCrateViewerContext | null;
}): Promise<string | null> => {
  const isOwner = viewer?.userId === crate.userId;
  let finalUsername = await resolvePublicShareUsername(
    crate.userId,
    crate.username,
  );

  if (!finalUsername && isOwner && viewer?.username) {
    await orm.Crates.where({ userId: crate.userId, id: crate.id }).updateFirst({
      username: viewer.username,
    });
    finalUsername = viewer.username;
  }

  return finalUsername;
};

export const mapPublicCrateHttpPayloadToClientResponse = (
  payload: PublicCrateHttpPayload,
): CrateWithReleasesResponse => {
  const wrappedReleases = payload.releases.map((release, index) => ({
    release,
    found_at: null,
    sort_order: (index + 1) * 1000,
  }));

  return {
    crate: payload.crate as unknown as CrateWithReleasesResponse["crate"],
    releases: wrappedReleases,
    markers: [],
    pagination: payload.pagination,
  };
};

export const loadPublicCrate = async (
  crateId: string,
  options: {
    pagination: LoadPublicCratePagination;
    viewer?: PublicCrateViewerContext | null;
  },
): Promise<PublicCrateHttpPayload | null> => {
  const crate = await findPublicCrateById(crateId);
  if (!crate) {
    return null;
  }

  const viewer = options.viewer ?? null;
  const finalUsername = await resolvePublicCrateUsername({ crate, viewer });

  const { skip, take, page, pageSize, all } = options.pagination;

  const total = await countRows(
    orm.CrateReleases.where({ userId: crate.userId, crateId }),
  );

  const layoutRows = await findCrateReleasesForLayout({
    where: {
      userId: crate.userId,
      crateId,
    },
    skip,
    take,
  });

  const releases = mapLayoutRowsToPublicReleases(layoutRows);

  return {
    crate: {
      id: crate.id,
      name: crate.name,
      username: finalUsername,
      is_default: crate.isDefault,
      private: crate.private,
      created_at: crate.createdAt,
      updated_at: crate.updatedAt,
    },
    releases,
    pagination: {
      page: all ? 1 : page,
      pageSize: all ? total : pageSize,
      total,
      totalPages: all ? 1 : Math.ceil(total / pageSize),
      hasNextPage: all ? false : page < Math.ceil(total / pageSize),
      hasPreviousPage: all ? false : page > 1,
    },
  };
};
