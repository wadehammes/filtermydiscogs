"use client";

import classNames from "classnames";
import { useEffect, useState } from "react";
import { CollectionSidePanelToggle } from "src/components/CollectionSidePanelToggle/CollectionSidePanelToggle.component";
import { usePlaybackPageScrollElement } from "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook";
import {
  CollectionGridPagination,
  type CollectionGridPaginationBindings,
} from "src/components/ReleasesClient/CollectionGridPagination.component";
import { ViewToggle } from "src/components/ViewToggle/ViewToggle.component";
import {
  COLLECTION_RELEASE_COUNT_STATUS_TEST_ID,
  formatCollectionGridRangeAccessibleLabel,
  formatCollectionGridToolbarRangeLabel,
  formatCollectionRandomModeToolbarLabel,
  formatCollectionReleaseCountAccessibleLabel,
} from "src/constants/collectionGridPagination.constants";
import {
  COLLECTION_HEADER_COMPACT_TOOLBAR_MEDIA_QUERY,
  COLLECTION_HEADER_INLINE_PAGINATION_MIN_PX,
} from "src/constants/layoutMediaQueries";
import type { CollectionSidePanelMode } from "src/hooks/useCrateDrawer.hook";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import { CheckThinIcon } from "src/styles/icons/CheckThinIcon.component";
import { Spinner } from "src/ui/Spinner/Spinner.component";
import { definedProps } from "src/utils/definedProps";
import styles from "./ReleasesHeader.module.css";

interface ReleasesHeaderProps {
  releaseCount: number;
  isCollectionLoading: boolean;
  showAllLoadedMessage: boolean;
  isRandomMode: boolean;
  currentView: "card" | "list" | "random";
  onViewChange: (view: "card" | "list" | "random") => void;
  onRandomClick: () => void;
  sidePanel: CollectionSidePanelMode;
  isSidePanelOpen: boolean;
  onSelectSidePanel: (panel: CollectionSidePanelMode) => void;
  deferSidePanelHighlight?: boolean;
  gridPagination?: CollectionGridPaginationBindings;
  randomModePoolCount?: number;
}

export const ReleasesHeader = ({
  releaseCount,
  isCollectionLoading,
  showAllLoadedMessage,
  isRandomMode,
  currentView,
  onViewChange,
  onRandomClick,
  sidePanel,
  isSidePanelOpen,
  onSelectSidePanel,
  deferSidePanelHighlight = false,
  gridPagination,
  randomModePoolCount,
}: ReleasesHeaderProps) => {
  const [isStuck, setIsStuck] = useState(false);
  const scrollElement = usePlaybackPageScrollElement();

  useEffect(() => {
    const getScrollY = () =>
      scrollElement
        ? scrollElement.scrollTop
        : window.scrollY || document.documentElement.scrollTop;

    const updateStuck = () => {
      setIsStuck(getScrollY() > 0);
    };

    updateStuck();

    const scrollTarget: HTMLElement | Window = scrollElement ?? window;
    scrollTarget.addEventListener("scroll", updateStuck, { passive: true });

    return () => {
      scrollTarget.removeEventListener("scroll", updateStuck);
    };
  }, [scrollElement]);

  const isBelowWideHeaderViewport = useMediaQuery(
    COLLECTION_HEADER_COMPACT_TOOLBAR_MEDIA_QUERY,
    true,
  );
  const [inlinePaginationFits, setInlinePaginationFits] = useState(false);
  const showInitialLoading = isCollectionLoading && releaseCount === 0;
  const showLoadingMore = isCollectionLoading && releaseCount > 0;

  useEffect(() => {
    const mainColumn = scrollElement;

    if (!mainColumn) {
      setInlinePaginationFits(false);
      return;
    }

    const updateInlinePaginationFits = () => {
      setInlinePaginationFits(
        mainColumn.clientWidth >= COLLECTION_HEADER_INLINE_PAGINATION_MIN_PX,
      );
    };

    updateInlinePaginationFits();

    const resizeObserver = new ResizeObserver(updateInlinePaginationFits);
    resizeObserver.observe(mainColumn);

    return () => {
      resizeObserver.disconnect();
    };
  }, [scrollElement]);

  const useInlineHeaderPagination =
    !isBelowWideHeaderViewport && inlinePaginationFits;
  const isHeaderCompactToolbar = !useInlineHeaderPagination;
  const randomModeTotalCount = randomModePoolCount ?? releaseCount;

  let releaseCountLabel = String(releaseCount);
  let releaseCountAccessibleLabel =
    formatCollectionReleaseCountAccessibleLabel(releaseCount);

  if (gridPagination) {
    releaseCountLabel = formatCollectionGridToolbarRangeLabel(
      gridPagination.pageIndex,
      gridPagination.pageSize,
      gridPagination.totalCount,
    );
    releaseCountAccessibleLabel = formatCollectionGridRangeAccessibleLabel(
      gridPagination.pageIndex,
      gridPagination.pageSize,
      gridPagination.totalCount,
    );
  } else if (isRandomMode || currentView === "random") {
    const randomModeLabel =
      formatCollectionRandomModeToolbarLabel(randomModeTotalCount);
    releaseCountLabel = randomModeLabel;
    releaseCountAccessibleLabel = randomModeLabel;
  }

  const releaseCountLabelsDiffer =
    releaseCountLabel !== releaseCountAccessibleLabel;

  const headerPagination = gridPagination ? (
    <CollectionGridPagination
      {...gridPagination}
      placement="header"
      presentation={!isHeaderCompactToolbar}
    />
  ) : null;

  return (
    <div
      className={classNames(styles.releasesHeader, {
        [styles.stuck]: isStuck,
      })}
    >
      <div
        className={classNames(styles.headerText, {
          [styles.headerTextWithPagination]:
            Boolean(gridPagination) && useInlineHeaderPagination,
        })}
      >
        {gridPagination && useInlineHeaderPagination ? (
          <div className={styles.headerTextGridPagination}>
            {headerPagination}
          </div>
        ) : null}
        {showInitialLoading ? (
          <span className={styles.loadingIcon}>
            <Spinner size="xs" aria-label="Loading releases" />
            <span>Loading releases...</span>
          </span>
        ) : (
          <p
            role="status"
            className={styles.releaseCount}
            data-testid={COLLECTION_RELEASE_COUNT_STATUS_TEST_ID}
            {...definedProps({
              "aria-label": releaseCountLabelsDiffer
                ? releaseCountAccessibleLabel
                : undefined,
            })}
          >
            {releaseCountLabelsDiffer ? (
              <>
                <span className={styles.releaseCountCompact}>
                  {releaseCountLabel}
                </span>
                <span className={styles.releaseCountVerbose}>
                  {releaseCountAccessibleLabel}
                </span>
              </>
            ) : (
              releaseCountAccessibleLabel
            )}
          </p>
        )}
        {showLoadingMore ? (
          <span className={styles.loadingIcon} role="status">
            <Spinner size="xs" aria-label="Loading more" />
            <span>Loading more...</span>
          </span>
        ) : null}
        {!isCollectionLoading && showAllLoadedMessage ? (
          <span className={styles.loadingIcon} role="status">
            <CheckThinIcon aria-hidden />
            <span>All releases loaded</span>
          </span>
        ) : null}
      </div>
      <div className={styles.headerControls}>
        <ViewToggle
          currentView={isRandomMode ? "random" : currentView}
          onViewChange={onViewChange}
          onRandomClick={onRandomClick}
          className={classNames(styles.viewToggleDesktop)}
        />
        <CollectionSidePanelToggle
          className={styles.sidePanelToggleDesktop}
          sidePanel={sidePanel}
          isDrawerOpen={isSidePanelOpen}
          onSelectSidePanel={onSelectSidePanel}
          deferSegmentHighlight={deferSidePanelHighlight}
        />
        {gridPagination && isHeaderCompactToolbar ? (
          <div className={styles.headerGridPagination}>{headerPagination}</div>
        ) : null}
      </div>
    </div>
  );
};
