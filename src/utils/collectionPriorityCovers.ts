import {
  COLLECTION_COVER_MIN_COLUMN_PX,
  COLLECTION_DESKTOP_PRIORITY_COVER_ROWS,
  COLLECTION_GRID_GAP_PX,
  COLLECTION_GRID_PADDING_INLINE_PX,
  COLLECTION_MOBILE_PRIORITY_COVER_COUNT,
  COLLECTION_MULTI_COLUMN_MIN_PX,
  COLLECTION_SIDEBAR_WIDTH_PX,
} from "src/constants/collectionGridLayout.constants";
import { LAYOUT_BREAKPOINT_DESKTOP_PX } from "src/constants/layoutMediaQueries";

interface CollectionPriorityCoverCountParams {
  isMobile: boolean;
  releaseCount: number;
  viewportWidthPx: number;
  sidebarOpen: boolean;
}

const resolveDesktopColumnCount = ({
  viewportWidthPx,
  sidebarOpen,
}: {
  viewportWidthPx: number;
  sidebarOpen: boolean;
}): number => {
  const reserveSidebar =
    sidebarOpen && viewportWidthPx >= LAYOUT_BREAKPOINT_DESKTOP_PX;
  const mainWidthPx = reserveSidebar
    ? viewportWidthPx - COLLECTION_SIDEBAR_WIDTH_PX
    : viewportWidthPx;

  if (mainWidthPx < COLLECTION_MULTI_COLUMN_MIN_PX) {
    return 1;
  }

  const gridWidthPx = mainWidthPx - COLLECTION_GRID_PADDING_INLINE_PX;
  const columnTrackPx = COLLECTION_COVER_MIN_COLUMN_PX + COLLECTION_GRID_GAP_PX;
  const columns = Math.floor(
    (gridWidthPx + COLLECTION_GRID_GAP_PX) / columnTrackPx,
  );

  return Math.max(1, columns);
};

export const resolveCollectionPriorityCoverCount = ({
  isMobile,
  releaseCount,
  viewportWidthPx,
  sidebarOpen,
}: CollectionPriorityCoverCountParams): number => {
  if (releaseCount <= 0) {
    return 0;
  }

  if (isMobile) {
    return Math.min(COLLECTION_MOBILE_PRIORITY_COVER_COUNT, releaseCount);
  }

  const columns = resolveDesktopColumnCount({
    viewportWidthPx,
    sidebarOpen,
  });

  return Math.min(
    releaseCount,
    columns * COLLECTION_DESKTOP_PRIORITY_COVER_ROWS,
  );
};
