import { COLLECTION_GRID_PAGE_SIZE } from "src/constants/collection";

export type CollectionGridPageItem =
  { type: "page"; page: number } | { type: "ellipsis" };

const range = (start: number, end: number): number[] => {
  if (end < start) {
    return [];
  }

  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
};

export const getCollectionGridPageCount = (
  itemCount: number,
  pageSize = COLLECTION_GRID_PAGE_SIZE,
): number => Math.max(1, Math.ceil(itemCount / pageSize));

export const clampCollectionGridPageIndex = (
  pageIndex: number,
  pageCount: number,
): number => Math.max(0, Math.min(pageIndex, Math.max(0, pageCount - 1)));

export const buildCollectionGridPageItems = (
  pageCount: number,
  pageIndex: number,
): CollectionGridPageItem[] => {
  if (pageCount <= 1) {
    return [];
  }

  const currentPage = pageIndex + 1;

  if (pageCount <= 7) {
    return range(1, pageCount).map((page) => ({ type: "page", page }));
  }

  const items: CollectionGridPageItem[] = [{ type: "page", page: 1 }];

  const siblingStart = Math.max(2, currentPage - 1);
  const siblingEnd = Math.min(pageCount - 1, currentPage + 1);

  if (siblingStart > 2) {
    items.push({ type: "ellipsis" });
  }

  for (const page of range(siblingStart, siblingEnd)) {
    items.push({ type: "page", page });
  }

  if (siblingEnd < pageCount - 1) {
    items.push({ type: "ellipsis" });
  }

  items.push({ type: "page", page: pageCount });

  return items;
};

export const sliceCollectionGridPageReleases = <T>(
  releases: T[],
  pageIndex: number,
  isRandomMode: boolean,
  isSearching: boolean,
  deferredReleases: T[],
  pageSize = COLLECTION_GRID_PAGE_SIZE,
): T[] => {
  const gridSourceReleases =
    isRandomMode || !isSearching ? releases : deferredReleases;

  if (isRandomMode) {
    return gridSourceReleases;
  }

  const pageCount = getCollectionGridPageCount(
    gridSourceReleases.length,
    pageSize,
  );
  const safePageIndex = clampCollectionGridPageIndex(pageIndex, pageCount);
  const start = safePageIndex * pageSize;
  return gridSourceReleases.slice(start, start + pageSize);
};

export const shouldShowCollectionGridPagination = (
  itemCount: number,
  isRandomMode: boolean,
  pageSize = COLLECTION_GRID_PAGE_SIZE,
): boolean => !isRandomMode && itemCount > pageSize;
