"use client";

import classNames from "classnames";
import { useEffect, useState } from "react";
import { CollectionSidePanelToggle } from "src/components/CollectionSidePanelToggle/CollectionSidePanelToggle.component";
import { usePlaybackPageScrollElement } from "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook";
import {
  CollectionGridPagination,
  type CollectionGridPaginationBindings,
} from "src/components/ReleasesClient/CollectionGridPagination.component";
import { Spinner } from "src/components/Spinner/Spinner.component";
import { ViewToggle } from "src/components/ViewToggle/ViewToggle.component";
import { COMPACT_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import type { CollectionSidePanelMode } from "src/hooks/useCrateDrawer.hook";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import { CheckThinIcon } from "src/styles/icons/CheckThinIcon.component";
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

  const isCompactLayout = useMediaQuery(COMPACT_LAYOUT_MEDIA_QUERY, true);
  const showInitialLoading = isCollectionLoading && releaseCount === 0;
  const showLoadingMore = isCollectionLoading && releaseCount > 0;
  const headerPagination = gridPagination ? (
    <CollectionGridPagination
      {...gridPagination}
      placement="header"
      presentation={!isCompactLayout}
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
            Boolean(gridPagination) && !isCompactLayout,
        })}
      >
        {showInitialLoading ? (
          <span className={styles.loadingIcon}>
            <Spinner size="xs" aria-label="Loading releases" />
            <span>Loading releases...</span>
          </span>
        ) : (
          <p role="status" className={styles.releaseCount}>
            Showing {releaseCount} releases
          </p>
        )}
        {gridPagination && !isCompactLayout ? (
          <div className={styles.headerTextGridPagination}>
            {headerPagination}
          </div>
        ) : null}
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
        {gridPagination && isCompactLayout ? (
          <div className={styles.headerGridPagination}>{headerPagination}</div>
        ) : null}
      </div>
    </div>
  );
};
