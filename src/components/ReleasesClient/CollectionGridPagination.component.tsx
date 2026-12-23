"use client";

import classNames from "classnames";
import { IconButton } from "src/components/IconButton/IconButton.component";
import { SegmentedControl } from "src/components/SegmentedControl/SegmentedControl.component";
import {
  COLLECTION_GRID_PAGE_NEXT_ARIA_LABEL,
  COLLECTION_GRID_PAGE_PREV_ARIA_LABEL,
  COLLECTION_GRID_PAGINATION_NAV_LABEL,
  formatCollectionGridPageLabel,
  formatCollectionGridRangeLabel,
  formatCollectionGridToolbarRangeLabel,
} from "src/constants/collectionGridPagination.constants";
import { COMPACT_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import ChevronLeftThin from "src/styles/icons/chevron-left-thin.svg";
import ChevronRightThin from "src/styles/icons/chevron-right-thin.svg";
import segmentedStyles from "src/styles/modules/segmented-control.module.css";
import { buildCollectionGridPageItems } from "src/utils/collectionGridPagination";
import { definedProps } from "src/utils/definedProps";
import styles from "./CollectionGridPagination.module.css";

export type CollectionGridPaginationBindings = {
  pageIndex: number;
  pageCount: number;
  pageSize: number;
  totalCount: number;
  canGoPrev: boolean;
  canGoNext: boolean;
  isOnLaterGridPage?: boolean;
  onPrevPage: () => void;
  onNextPage: () => void;
  onGoToPage: (pageIndex: number) => void;
};

type CollectionGridPaginationProps = CollectionGridPaginationBindings & {
  placement?: "footer" | "header";
  presentation?: boolean;
};

export const CollectionGridPagination = ({
  pageIndex,
  pageCount,
  pageSize,
  totalCount,
  canGoPrev,
  canGoNext,
  isOnLaterGridPage = false,
  onPrevPage,
  onNextPage,
  onGoToPage,
  placement = "footer",
  presentation = false,
}: CollectionGridPaginationProps) => {
  const isCompactLayout = useMediaQuery(COMPACT_LAYOUT_MEDIA_QUERY, true);
  const rangeLabel = formatCollectionGridRangeLabel(
    pageIndex,
    pageSize,
    totalCount,
  );
  const pageItems = buildCollectionGridPageItems(pageCount, pageIndex);
  const showDesktopPageNumbers = !isCompactLayout && placement === "footer";
  const showRange = placement === "footer";
  const showToolbar =
    placement === "header" || (placement === "footer" && !isCompactLayout);
  const usesPaginationLandmark = showToolbar && !presentation;
  const Root = usesPaginationLandmark ? "nav" : "div";
  const isFooterPlacement = placement === "footer";
  const toolbarCenterLabel =
    placement === "header"
      ? formatCollectionGridToolbarRangeLabel(pageIndex, pageSize, totalCount)
      : formatCollectionGridPageLabel(pageIndex, pageCount);

  return (
    <Root
      className={styles.nav}
      {...definedProps({
        "aria-label": usesPaginationLandmark
          ? COLLECTION_GRID_PAGINATION_NAV_LABEL
          : undefined,
      })}
      data-layout={
        placement === "header" || isCompactLayout ? "compact" : "wide"
      }
      data-placement={placement}
      data-on-later-page={isOnLaterGridPage ? "true" : "false"}
      data-testid="fmdCollectionGridPagination"
    >
      {showRange ? (
        <p className={styles.rangeLabel} role="status">
          {rangeLabel}
        </p>
      ) : null}

      {showToolbar ? (
        <div className={styles.toolbar}>
          <SegmentedControl
            legend={COLLECTION_GRID_PAGINATION_NAV_LABEL}
            className={styles.segmentedControl}
          >
            <IconButton
              type="button"
              className={classNames(
                segmentedStyles.segment,
                { [styles.segment]: isFooterPlacement },
                styles.navSegment,
                {
                  [styles.navSegmentDisabled]: !canGoPrev,
                },
              )}
              iconClassName={styles.segmentIcon}
              data-testid="fmdCollectionGridPaginationPrev"
              aria-label={COLLECTION_GRID_PAGE_PREV_ARIA_LABEL}
              disabled={!canGoPrev}
              onClick={onPrevPage}
            >
              <ChevronLeftThin aria-hidden />
            </IconButton>

            <span
              className={classNames(
                segmentedStyles.segment,
                { [styles.segment]: isFooterPlacement },
                styles.compactPageLabel,
                {
                  [styles.compactPageLabelActive]: isOnLaterGridPage,
                  [styles.toolbarRangeLabel]: placement === "header",
                },
              )}
              data-testid="fmdCollectionGridPaginationCompactPage"
              {...definedProps({
                role: placement === "header" ? "status" : undefined,
              })}
            >
              {toolbarCenterLabel}
            </span>

            {showDesktopPageNumbers
              ? pageItems.map((item, index) => {
                  if (item.type === "ellipsis") {
                    return (
                      <span
                        key={`ellipsis-${index}`}
                        className={classNames(
                          segmentedStyles.segment,
                          { [styles.segment]: isFooterPlacement },
                          styles.pageEllipsis,
                          styles.desktopPageItem,
                        )}
                        aria-hidden
                      >
                        …
                      </span>
                    );
                  }

                  const isActive = item.page === pageIndex + 1;

                  return (
                    <button
                      key={`page-${item.page}`}
                      type="button"
                      className={classNames(
                        segmentedStyles.segment,
                        { [styles.segment]: isFooterPlacement },
                        styles.desktopPageItem,
                        styles.pageNumberSegment,
                        {
                          [segmentedStyles.active]: isActive,
                        },
                      )}
                      data-testid={`fmdCollectionGridPaginationPage-${item.page}`}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => onGoToPage(item.page - 1)}
                    >
                      {item.page}
                    </button>
                  );
                })
              : null}

            <IconButton
              type="button"
              className={classNames(
                segmentedStyles.segment,
                { [styles.segment]: isFooterPlacement },
                styles.navSegment,
                {
                  [styles.navSegmentDisabled]: !canGoNext,
                },
              )}
              iconClassName={styles.segmentIcon}
              data-testid="fmdCollectionGridPaginationNext"
              aria-label={COLLECTION_GRID_PAGE_NEXT_ARIA_LABEL}
              disabled={!canGoNext}
              onClick={onNextPage}
            >
              <ChevronRightThin aria-hidden />
            </IconButton>
          </SegmentedControl>
        </div>
      ) : null}
    </Root>
  );
};
