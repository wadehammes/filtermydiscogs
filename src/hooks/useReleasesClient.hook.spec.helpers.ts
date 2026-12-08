import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "src/api/urls";
import { useFiltersDispatch } from "src/hooks/useFilterAtoms.hook";
import { useReleasesClient } from "src/hooks/useReleasesClient.hook";
import { collectionFactory } from "src/tests/factories/Collection.factory";
import type { releaseFactory } from "src/tests/factories/Release.factory";
import {
  type IntersectionObserverMockControls,
  setupIntersectionObserverMock,
} from "src/tests/mocks/mockIntersectionObserver.mock";
import { act } from "test-utils";

export const mockFetchDiscogsCollection = jest.mocked(api.discogsCollection);
export const mockUpdateUserPreferences = jest.mocked(api.updateUserPreferences);
export const mockUseRouter = jest.mocked(useRouter);
export const mockUsePathname = jest.mocked(usePathname);
export const mockUseSearchParams = jest.mocked(useSearchParams);

export const INITIAL_VISIBLE_RELEASES = 100;
export const VISIBLE_BATCH_SIZE = 100;

export let intersectionObserver: IntersectionObserverMockControls;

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

export const triggerSentinelIntersection = (
  infiniteScrollRef: (node?: Element | null) => void,
) => {
  const sentinel = document.createElement("div");
  act(() => {
    infiniteScrollRef(sentinel);
  });
  act(() => {
    intersectionObserver.triggerIntersection(sentinel, true);
  });
};

export const setupReleasesClientInfiniteScrollBeforeEach = () => {
  intersectionObserver = setupIntersectionObserverMock();
};
