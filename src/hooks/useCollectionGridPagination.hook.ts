import { useCallback, useEffect, useState } from "react";
import { COLLECTION_GRID_PAGE_SIZE } from "src/constants/collection";
import {
  clampCollectionGridPageIndex,
  getCollectionGridPageCount,
} from "src/utils/collectionGridPagination";

interface UseCollectionGridPaginationParams {
  scrollElement: HTMLElement | null | undefined;
  gridSourceLength: number;
  pageResetKey: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  hasReleases: boolean;
}

export const useCollectionGridPagination = ({
  scrollElement,
  gridSourceLength,
  pageResetKey,
  hasNextPage,
  isFetchingNextPage,
  hasReleases,
}: UseCollectionGridPaginationParams) => {
  const [pageIndex, setPageIndex] = useState(0);
  const [lastPageResetKey, setLastPageResetKey] = useState(pageResetKey);
  const [showAllLoadedMessage, setShowAllLoadedMessage] = useState(false);

  const pageCount = getCollectionGridPageCount(gridSourceLength);
  const isPageResetRender = lastPageResetKey !== pageResetKey;

  if (isPageResetRender) {
    setLastPageResetKey(pageResetKey);
    if (pageIndex !== 0) {
      setPageIndex(0);
    }
  }

  const effectivePageIndex = isPageResetRender
    ? 0
    : clampCollectionGridPageIndex(pageIndex, pageCount);

  if (!isPageResetRender && effectivePageIndex !== pageIndex) {
    setPageIndex(effectivePageIndex);
  }

  const scrollGridToTop = useCallback(() => {
    if (scrollElement) {
      if (typeof scrollElement.scrollTo === "function") {
        scrollElement.scrollTo({ top: 0, behavior: "instant" });
      } else {
        scrollElement.scrollTop = 0;
      }
      return;
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }, [scrollElement]);

  const goToPageIndex = useCallback(
    (nextIndex: number) => {
      const resolved = clampCollectionGridPageIndex(nextIndex, pageCount);
      setPageIndex((previous) => {
        if (previous === resolved) {
          return previous;
        }
        scrollGridToTop();
        return resolved;
      });
    },
    [pageCount, scrollGridToTop],
  );

  useEffect(() => {
    const allLoaded = !(hasNextPage || isFetchingNextPage) && hasReleases;
    let timeout: NodeJS.Timeout | undefined;

    if (allLoaded) {
      setShowAllLoadedMessage(true);
      timeout = setTimeout(() => {
        setShowAllLoadedMessage(false);
      }, 3000);
    } else {
      setShowAllLoadedMessage(false);
    }

    return () => {
      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, [hasNextPage, isFetchingNextPage, hasReleases]);

  useEffect(() => {
    void pageResetKey;
    scrollGridToTop();
  }, [pageResetKey, scrollGridToTop]);

  const canGoPrev = effectivePageIndex > 0;
  const canGoNext = effectivePageIndex < pageCount - 1;

  return {
    pageIndex: effectivePageIndex,
    pageCount,
    pageSize: COLLECTION_GRID_PAGE_SIZE,
    showAllLoadedMessage,
    canGoPrev,
    canGoNext,
    goToPrevPage: () => goToPageIndex(effectivePageIndex - 1),
    goToNextPage: () => goToPageIndex(effectivePageIndex + 1),
    goToPageIndex,
  };
};
