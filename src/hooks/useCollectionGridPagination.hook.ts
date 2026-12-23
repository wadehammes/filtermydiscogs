"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { COLLECTION_GRID_PAGE_SIZE } from "src/constants/collection";
import {
  buildPathWithCollectionGridPage,
  parseCollectionGridPageIndexFromSearchParams,
} from "src/utils/collectionGridPageUrl";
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
  urlSync?: boolean;
}

export const useCollectionGridPagination = ({
  scrollElement,
  gridSourceLength,
  pageResetKey,
  hasNextPage,
  isFetchingNextPage,
  hasReleases,
  urlSync = true,
}: UseCollectionGridPaginationParams) => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pageIndex, setPageIndex] = useState(0);
  const [lastPageResetKey, setLastPageResetKey] = useState(pageResetKey);
  const [showAllLoadedMessage, setShowAllLoadedMessage] = useState(false);
  const pageResetKeyRef = useRef(pageResetKey);

  const pageCount = getCollectionGridPageCount(gridSourceLength);
  const urlPageIndex = urlSync
    ? parseCollectionGridPageIndexFromSearchParams(searchParams)
    : pageIndex;
  const isPageResetRender = lastPageResetKey !== pageResetKey;

  if (isPageResetRender) {
    setLastPageResetKey(pageResetKey);
    if (!urlSync && pageIndex !== 0) {
      setPageIndex(0);
    }
  }

  const effectivePageIndex = isPageResetRender
    ? 0
    : clampCollectionGridPageIndex(urlPageIndex, pageCount);

  if (!(urlSync || isPageResetRender) && effectivePageIndex !== pageIndex) {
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

  const navigateToPageIndex = useCallback(
    (nextIndex: number, history: "push" | "replace") => {
      const resolved = clampCollectionGridPageIndex(nextIndex, pageCount);

      if (urlSync) {
        const nextPath = buildPathWithCollectionGridPage({
          pathname,
          searchParams,
          pageIndex: resolved,
        });
        const navigate = history === "push" ? router.push : router.replace;
        navigate(nextPath, { scroll: false });
      } else {
        setPageIndex((previous) => {
          if (previous === resolved) {
            return previous;
          }
          scrollGridToTop();
          return resolved;
        });
        return;
      }

      if (resolved !== effectivePageIndex) {
        scrollGridToTop();
      }
    },
    [
      effectivePageIndex,
      pageCount,
      pathname,
      router,
      scrollGridToTop,
      searchParams,
      urlSync,
    ],
  );

  const goToPageIndex = useCallback(
    (nextIndex: number) => {
      navigateToPageIndex(nextIndex, "push");
    },
    [navigateToPageIndex],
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
    if (pageResetKeyRef.current === pageResetKey) {
      return;
    }

    pageResetKeyRef.current = pageResetKey;
    navigateToPageIndex(0, "replace");
    scrollGridToTop();
  }, [pageResetKey, navigateToPageIndex, scrollGridToTop]);

  useEffect(() => {
    if (
      !urlSync ||
      isPageResetRender ||
      !hasReleases ||
      gridSourceLength === 0
    ) {
      return;
    }

    const clamped = clampCollectionGridPageIndex(urlPageIndex, pageCount);

    if (clamped === urlPageIndex) {
      return;
    }

    navigateToPageIndex(clamped, "replace");
  }, [
    gridSourceLength,
    hasReleases,
    isPageResetRender,
    navigateToPageIndex,
    pageCount,
    urlPageIndex,
    urlSync,
  ]);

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
    isOnLaterGridPage: effectivePageIndex > 0,
  };
};
