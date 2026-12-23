import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "src/api/urls";
import { COLLECTION_GRID_PAGE_SIZE } from "src/constants/collection";
import { useFiltersDispatch } from "src/hooks/useFilterAtoms.hook";
import { useReleasesClient } from "src/hooks/useReleasesClient.hook";
import { collectionFactory } from "src/tests/factories/Collection.factory";
import type { releaseFactory } from "src/tests/factories/Release.factory";
export const mockFetchDiscogsCollection = jest.mocked(api.discogsCollection);
export const mockUpdateUserPreferences = jest.mocked(api.updateUserPreferences);
export const mockUseRouter = jest.mocked(useRouter);
export const mockUsePathname = jest.mocked(usePathname);
export const mockUseSearchParams = jest.mocked(useSearchParams);

export const COLLECTION_GRID_PAGE_SIZE_TEST = COLLECTION_GRID_PAGE_SIZE;

export const applyUrl = (url: string) => {
  const queryIndex = url.indexOf("?");

  mockUseSearchParams.mockReturnValue(
    (queryIndex >= 0
      ? new URLSearchParams(url.slice(queryIndex + 1))
      : new URLSearchParams()) as ReturnType<typeof useSearchParams>,
  );
};

export const buildSinglePageCollection = (
  releases: ReturnType<typeof releaseFactory.buildList>,
) => {
  const page = collectionFactory.build(
    { releases },
    { page: 1, totalPages: 1, releaseCount: releases.length },
  );
  page.pagination.urls.next = "";
  return page;
};

export const useReleasesClientHarness = (
  scrollElement: HTMLElement | null = null,
) => {
  const client = useReleasesClient({ scrollElement });
  const filtersDispatch = useFiltersDispatch();

  return {
    ...client,
    filtersDispatch,
  };
};

export const setupReleasesClientPaginationBeforeEach = () => {};
