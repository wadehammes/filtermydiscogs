"use client";

import { Menu } from "@base-ui/react/menu";
import classNames from "classnames";
import { useCallback, useMemo, useState } from "react";
import { InlinePopoverMenu } from "src/components/InlinePopoverMenu/InlinePopoverMenu.component";
import {
  COLLECTION_GRID_PAGE_JUMP_MENU_HEADING,
  formatCollectionGridPageJumpTriggerAriaLabel,
  formatCollectionGridPageLabel,
  formatCollectionGridPageMenuItemLabel,
} from "src/constants/collectionGridPagination.constants";
import segmentedStyles from "src/styles/modules/segmented-control.module.css";
import paginationStyles from "./CollectionGridPagination.module.css";
import styles from "./CollectionGridPaginationPageJump.module.css";

type CollectionGridPaginationPageJumpProps = {
  pageIndex: number;
  pageCount: number;
  isFooterPlacement: boolean;
  isOnLaterGridPage: boolean;
  onGoToPage: (pageIndex: number) => void;
};

export const CollectionGridPaginationPageJump = ({
  pageIndex,
  pageCount,
  isFooterPlacement,
  isOnLaterGridPage,
  onGoToPage,
}: CollectionGridPaginationPageJumpProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const pageLabel = formatCollectionGridPageLabel(pageIndex, pageCount);
  const pageNumbers = useMemo(
    () => Array.from({ length: pageCount }, (_, index) => index + 1),
    [pageCount],
  );

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleSelectPage = useCallback(
    (selectedPageOneBased: number) => {
      const nextPageIndex = selectedPageOneBased - 1;

      if (nextPageIndex !== pageIndex) {
        onGoToPage(nextPageIndex);
      }

      closeMenu();
    },
    [closeMenu, onGoToPage, pageIndex],
  );

  if (pageCount <= 1) {
    return (
      <span
        className={classNames(
          segmentedStyles.segment,
          paginationStyles.paginationSegment,
          { [paginationStyles.segment]: isFooterPlacement },
          paginationStyles.compactPageLabel,
          {
            [paginationStyles.compactPageLabelActive]: isOnLaterGridPage,
          },
        )}
        data-testid="fmdCollectionGridPaginationCompactPage"
      >
        {pageLabel}
      </span>
    );
  }

  return (
    <Menu.Root open={isOpen} onOpenChange={setIsOpen} modal={false}>
      <Menu.Trigger
        className={classNames(
          segmentedStyles.segment,
          paginationStyles.paginationSegment,
          { [paginationStyles.segment]: isFooterPlacement },
          paginationStyles.compactPageLabel,
          styles.compactPageJumpTrigger,
          {
            [paginationStyles.compactPageLabelActive]: isOnLaterGridPage,
          },
        )}
        data-testid="fmdCollectionGridPaginationCompactPage"
        aria-label={formatCollectionGridPageJumpTriggerAriaLabel(
          pageIndex,
          pageCount,
        )}
      >
        {pageLabel}
      </Menu.Trigger>
      <InlinePopoverMenu.Panel
        align="center"
        scrollable
        side="bottom"
        testId="fmdCollectionGridPaginationPageMenu"
      >
        <InlinePopoverMenu.Heading>
          {COLLECTION_GRID_PAGE_JUMP_MENU_HEADING}
        </InlinePopoverMenu.Heading>
        <InlinePopoverMenu.List>
          {pageNumbers.map((pageOneBased) => {
            const isActivePage = pageOneBased === pageIndex + 1;

            return (
              <InlinePopoverMenu.Item
                key={pageOneBased}
                label={formatCollectionGridPageMenuItemLabel(pageOneBased)}
                className={classNames(styles.pageMenuPageNumber, {
                  [styles.pageMenuItemActive]: isActivePage,
                })}
                aria-current={isActivePage ? "page" : undefined}
                onClick={(event) => {
                  event.stopPropagation();
                  handleSelectPage(pageOneBased);
                }}
              >
                {formatCollectionGridPageMenuItemLabel(pageOneBased)}
              </InlinePopoverMenu.Item>
            );
          })}
        </InlinePopoverMenu.List>
      </InlinePopoverMenu.Panel>
    </Menu.Root>
  );
};
