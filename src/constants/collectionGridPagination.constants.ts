export const COLLECTION_RELEASE_COUNT_STATUS_TEST_ID =
  "fmdCollectionReleaseCount";

export const COLLECTION_GRID_PAGE_PREV_ARIA_LABEL = "Previous collection page";

export const COLLECTION_GRID_PAGE_NEXT_ARIA_LABEL = "Next collection page";

export const COLLECTION_GRID_PAGINATION_NAV_LABEL = "Collection pages";

export const COLLECTION_GRID_PAGE_JUMP_MENU_HEADING = "Go to page";

export const formatCollectionGridPageMenuItemLabel = (pageOneBased: number) =>
  `Page ${pageOneBased}`;

export const formatCollectionGridPageJumpTriggerAriaLabel = (
  pageIndex: number,
  pageCount: number,
): string =>
  `${formatCollectionGridPageLabel(pageIndex, pageCount)}, choose page`;

export const formatCollectionGridPageLabel = (
  pageIndex: number,
  pageCount: number,
): string => `${pageIndex + 1} of ${pageCount}`;

export const formatCollectionGridRangeLabel = (
  pageIndex: number,
  pageSize: number,
  totalCount: number,
): string => {
  if (totalCount <= 0) {
    return "";
  }

  const start = pageIndex * pageSize + 1;
  const end = Math.min((pageIndex + 1) * pageSize, totalCount);

  return `${start}–${end} of ${totalCount}`;
};

export const formatCollectionGridToolbarRangeLabel = (
  pageIndex: number,
  pageSize: number,
  totalCount: number,
): string => formatCollectionGridRangeLabel(pageIndex, pageSize, totalCount);

export const formatCollectionReleaseCountAccessibleLabel = (
  releaseCount: number,
): string => `Showing ${releaseCount} releases`;

export const formatCollectionRandomModeToolbarLabel = (
  totalCount: number,
): string => {
  if (totalCount <= 0) {
    return "";
  }

  return `Showing 1 of ${totalCount} releases`;
};

export const formatCollectionGridRangeAccessibleLabel = (
  pageIndex: number,
  pageSize: number,
  totalCount: number,
): string => {
  const range = formatCollectionGridRangeLabel(pageIndex, pageSize, totalCount);

  return range ? `Showing ${range} releases` : "";
};
