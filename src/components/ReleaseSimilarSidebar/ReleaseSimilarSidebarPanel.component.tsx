"use client";

import classNames from "classnames";
import type { RefObject } from "react";
import { ReleaseSimilarSidebarReleaseList } from "src/components/ReleaseSimilarSidebar/ReleaseSimilarSidebarReleaseList.component";
import {
  RELEASE_SIMILAR_SIDEBAR_SUBTITLE,
  RELEASE_SIMILAR_SIDEBAR_TITLE,
} from "src/constants/releaseSimilarSidebar.constants";
import type { DiscogsRelease } from "src/types";
import { Tooltip } from "src/ui/Tooltip/Tooltip.component";
import { definedProps } from "src/utils/definedProps";
import styles from "./ReleaseSimilarSidebar.module.css";
import { ReleaseSimilarSidebarPagination } from "./ReleaseSimilarSidebarPagination.component";

type ReleaseSimilarSidebarPanelProps = {
  variant: "aside" | "inline";
  isLoading: boolean;
  showSimilarEmpty: boolean;
  similarReleases: DiscogsRelease[];
  totalSimilarMatchCount: number;
  similarPageCount: number;
  similarPageIndex: number;
  canGoSimilarPagePrev: boolean;
  canGoSimilarPageNext: boolean;
  listRef: RefObject<HTMLDivElement | null>;
  onSimilarPagePrev?: () => void;
  onSimilarPageNext?: () => void;
  onReleaseClick?: (instanceId: string) => void;
};

export const ReleaseSimilarSidebarPanel = ({
  variant,
  isLoading,
  showSimilarEmpty,
  similarReleases,
  totalSimilarMatchCount,
  similarPageCount,
  similarPageIndex,
  canGoSimilarPagePrev,
  canGoSimilarPageNext,
  listRef,
  onSimilarPagePrev,
  onSimilarPageNext,
  onReleaseClick,
}: ReleaseSimilarSidebarPanelProps) => (
  <>
    <div
      className={styles.sidebarHeader}
      {...(variant === "inline"
        ? { "data-fmd-release-similar-scroll-target": "" }
        : {})}
    >
      <div className={styles.sidebarHeaderCopy}>
        <h3 className={styles.sidebarTitle}>{RELEASE_SIMILAR_SIDEBAR_TITLE}</h3>
        <p className={styles.sidebarSubtitle}>
          {RELEASE_SIMILAR_SIDEBAR_SUBTITLE}
        </p>
      </div>
    </div>
    <Tooltip.Provider closeDelay={80} delay={250}>
      <div
        className={classNames(
          styles.sidebarActions,
          classNames({
            [styles.sidebarActionsInlineSticky]: variant === "inline",
          }),
        )}
      >
        <ReleaseSimilarSidebarPagination
          totalSimilarMatchCount={totalSimilarMatchCount}
          similarPageCount={similarPageCount}
          similarPageIndex={similarPageIndex}
          canGoSimilarPagePrev={canGoSimilarPagePrev}
          canGoSimilarPageNext={canGoSimilarPageNext}
          {...definedProps({
            onSimilarPagePrev,
            onSimilarPageNext,
          })}
        />
      </div>
    </Tooltip.Provider>
    <ReleaseSimilarSidebarReleaseList
      variant={variant}
      isLoading={isLoading}
      showSimilarEmpty={showSimilarEmpty}
      similarReleases={similarReleases}
      listRef={listRef}
      {...definedProps({ onReleaseClick })}
    />
  </>
);
