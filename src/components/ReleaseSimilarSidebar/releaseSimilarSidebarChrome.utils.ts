export const shouldMountReleaseSimilarSidebar = (
  isLoading: boolean,
  visibleReleaseCount: number,
  totalSimilarMatchCount = 0,
): boolean =>
  isLoading || visibleReleaseCount > 0 || totalSimilarMatchCount > 0;

export const getReleaseSimilarSidebarChrome = ({
  similarPageCount,
  hasPaginationHandlers,
}: {
  isLoading: boolean;
  visibleReleaseCount: number;
  totalSimilarMatchCount: number;
  similarPageCount: number;
  hasPaginationHandlers: boolean;
}) => ({
  showSimilarPagination: similarPageCount > 1 && hasPaginationHandlers,
});
