import {
  CRATE_HUB_PREVIEW_ROW_LIMIT,
  groupPreviewThumbsByCrateId,
  listCrateCoverThumbUrlsInOrder,
} from "src/lib/crate-preview";
import { orm } from "src/lib/db";
import { PLAYLIST_HERO_MOSAIC_MAX_TILES } from "src/utils/playlistMosaic";

export const fetchCratePreviewThumbs = async ({
  userId,
  crateIds,
}: {
  userId: number;
  crateIds: string[];
}): Promise<Map<string, string[]>> => {
  if (crateIds.length === 0) {
    return new Map();
  }

  const rows = await orm.CrateReleases.where({ userId })
    .where((release) => release.crateId.in(crateIds))
    .orderBy((release) => release.crateId.asc())
    .orderBy((release) => release.sortOrder.asc())
    .orderBy((release) => release.addedAt.asc())
    .limit(crateIds.length * CRATE_HUB_PREVIEW_ROW_LIMIT)
    .select("crateId", "releaseData")
    .all();

  return groupPreviewThumbsByCrateId(
    rows.map((row) => ({
      crate_id: row.crateId,
      release_data: row.releaseData,
    })),
  );
};

export const fetchPublicCrateCoverThumbUrls = async ({
  userId,
  crateId,
  maxThumbs = PLAYLIST_HERO_MOSAIC_MAX_TILES,
}: {
  userId: number;
  crateId: string;
  maxThumbs?: number;
}): Promise<string[]> => {
  const take = Math.max(maxThumbs * 4, maxThumbs);
  const rows = await orm.CrateReleases.where({ userId, crateId })
    .orderBy((release) => release.sortOrder.asc())
    .orderBy((release) => release.addedAt.asc())
    .limit(take)
    .select("releaseData")
    .all();

  return listCrateCoverThumbUrlsInOrder(
    rows.map((row) => ({ release_data: row.releaseData })),
    maxThumbs,
  );
};
