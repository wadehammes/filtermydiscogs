import type { DiscogsRelease } from "src/types";
import type { FacetOptions } from "src/types/filters.types";
import { listDiscogsReleasesFromPersistedCollectionCache } from "src/utils/collectionCacheReleases";
import { computeFacetOptions } from "src/utils/computeFacetOptions";
import { inactiveFilterSelectionDefaults } from "src/utils/filtersStorage";

export const pickLargerDiscogsReleaseCatalog = ({
  inMemoryReleases,
  persistedReleases,
}: {
  inMemoryReleases: readonly DiscogsRelease[];
  persistedReleases: readonly DiscogsRelease[] | null;
}): DiscogsRelease[] => {
  if (!persistedReleases?.length) {
    return [...inMemoryReleases];
  }

  if (persistedReleases.length >= inMemoryReleases.length) {
    return [...persistedReleases];
  }

  return [...inMemoryReleases];
};

export const resolveCollectionCommandSetListCatalogSource = async ({
  username,
  inMemoryReleases,
  winnowedFacetOptions,
}: {
  username: string | null;
  inMemoryReleases: readonly DiscogsRelease[];
  winnowedFacetOptions: FacetOptions;
}): Promise<{
  releases: DiscogsRelease[];
  commandPaletteFacetOptions: FacetOptions;
}> => {
  const trimmedUsername = username?.trim() ?? "";
  const persisted =
    trimmedUsername.length > 0
      ? await listDiscogsReleasesFromPersistedCollectionCache(trimmedUsername)
      : null;

  const releases = pickLargerDiscogsReleaseCatalog({
    inMemoryReleases,
    persistedReleases: persisted,
  });

  const commandPaletteFacetOptions =
    releases.length > 0
      ? computeFacetOptions({
          releases,
          ...inactiveFilterSelectionDefaults,
        })
      : winnowedFacetOptions;

  return { releases, commandPaletteFacetOptions };
};
