"use client";

import classNames from "classnames";
import { useRef } from "react";
import { definedProps } from "src/utils/definedProps";
import styles from "./ReleaseSimilarSidebar.module.css";
import type { ReleaseSimilarSidebarProps } from "./ReleaseSimilarSidebar.types";
import { ReleaseSimilarSidebarPanel } from "./ReleaseSimilarSidebarPanel.component";
import { useReleaseSimilarPaginationScroll } from "./useReleaseSimilarPaginationScroll.hook";

export const ReleaseSimilarSidebar = ({
  similarReleases,
  totalSimilarMatchCount = similarReleases.length,
  similarPageCount = 1,
  similarPageIndex = 0,
  isLoading = false,
  showSimilarEmpty = false,
  canGoSimilarPagePrev = false,
  canGoSimilarPageNext = false,
  onSimilarPagePrev,
  onSimilarPageNext,
  onReleaseClick,
  variant = "aside",
}: ReleaseSimilarSidebarProps) => {
  const rootRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useReleaseSimilarPaginationScroll({
    variant,
    isLoading,
    similarPageIndex,
    similarReleaseCount: similarReleases.length,
    totalSimilarMatchCount,
    sectionRef: rootRef,
    listRef,
  });

  const Root = variant === "inline" ? "section" : "aside";

  return (
    <Root
      ref={rootRef}
      className={classNames(
        classNames({
          [styles.sidebarInline]: variant === "inline",
          [styles.sidebarAside]: variant !== "inline",
        }),
      )}
      aria-label="Similar in your collection"
      data-testid="fmdReleaseSimilarSidebar"
    >
      <ReleaseSimilarSidebarPanel
        variant={variant}
        isLoading={isLoading}
        showSimilarEmpty={showSimilarEmpty && !isLoading}
        similarReleases={similarReleases}
        totalSimilarMatchCount={totalSimilarMatchCount}
        similarPageCount={similarPageCount}
        similarPageIndex={similarPageIndex}
        canGoSimilarPagePrev={canGoSimilarPagePrev}
        canGoSimilarPageNext={canGoSimilarPageNext}
        listRef={listRef}
        {...definedProps({
          onSimilarPagePrev,
          onSimilarPageNext,
          onReleaseClick,
        })}
      />
    </Root>
  );
};
