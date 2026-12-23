import { useCallback, useEffect, useState } from "react";
import { COLLECTION_GRID_PAGE_SIZE } from "src/constants/collection";
import {
  clampCollectionGridPageIndex,
  getCollectionGridPageCount,
} from "src/utils/collectionGridPagination";

interface UseCollectionGridPaginationParams {
  scrollElement: HTMLElement | null | undefined;
  gridSourceLength: number;
  isRandomMode: boolean;
  pageResetKey: string;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  hasReleases: boolean;
}

export const useCollectionGridPagination = ({
  scrollElement,
  gridSourceLength,
  isRandomMode,
  pageResetKey,
  hasNextPage,
  isFetchingNextPage,
  hasReleases,
}: UseCollectionGridPaginationParams) => {
  const [pageIndex, setPageIndex] = useState(0);
  const [showAllLoadedMessage, setShowAllLoadedMessage] = useState(false);

  const pageCount = getCollectionGridPageCount(gridSourceLength);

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
    setPageIndex(0);
    scrollGridToTop();
  }, [pageResetKey, scrollGridToTop]);

  useEffect(() => {
    setPageIndex((current) => clampCollectionGridPageIndex(current, pageCount));
  }, [pageCount]);

  const canGoPrev = pageIndex > 0;
  const canGoNext = pageIndex < pageCount - 1;

  return {
    pageIndex,
    pageCount,
    pageSize: COLLECTION_GRID_PAGE_SIZE,
    showAllLoadedMessage,
    canGoPrev,
    canGoNext,
    goToPrevPage: () => goToPageIndex(pageIndex - 1),
    goToNextPage: () => goToPageIndex(pageIndex + 1),
    goToPageIndex,
  };
};
