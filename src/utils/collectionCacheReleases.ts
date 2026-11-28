import type { DiscogsCollection, DiscogsRelease } from "src/types";
import { readPersistedCollectionCache } from "src/utils/collectionCacheStorage";
import { getEffectiveCollectionPages } from "src/utils/collectionPagination";

export const listDiscogsReleasesFromCollectionPages = (
  pages: readonly DiscogsCollection[],
): DiscogsRelease[] =>
  getEffectiveCollectionPages({ pages: [...pages] }).flatMap((page) =>
    page.releases.map((release) => ({
      ...release,
      notes: release.notes ?? [],
    })),
  );

export const listDiscogsReleasesFromPersistedCollectionCache = async (
  username: string,
): Promise<DiscogsRelease[] | null> => {
  const cached = await readPersistedCollectionCache(username);
  if (!cached) {
    return null;
  }

  return listDiscogsReleasesFromCollectionPages(cached.pages);
};
