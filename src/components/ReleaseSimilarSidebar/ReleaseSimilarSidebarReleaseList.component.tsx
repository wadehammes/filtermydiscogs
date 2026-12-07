"use client";

import classNames from "classnames";
import type { RefObject } from "react";
import { PageLoader } from "src/components/PageLoader/PageLoader.component";
import { ReleaseSimilarReleaseItem } from "src/components/ReleaseSimilarReleaseItem/ReleaseSimilarReleaseItem.component";
import { RELEASE_SIMILAR_SIDEBAR_EMPTY_MESSAGE } from "src/constants/releaseSimilarSidebar.constants";
import type { DiscogsRelease } from "src/types";
import { definedProps } from "src/utils/definedProps";
import styles from "./ReleaseSimilarSidebar.module.css";

type ReleaseSimilarSidebarReleaseListProps = {
  variant: "aside" | "inline";
  showSimilarEmpty: boolean;
  similarReleases: DiscogsRelease[];
  listRef: RefObject<HTMLDivElement | null>;
  onReleaseClick?: (instanceId: string) => void;
};

export const ReleaseSimilarSidebarReleaseList = ({
  variant,
  showSimilarEmpty,
  similarReleases,
  listRef,
  onReleaseClick,
}: ReleaseSimilarSidebarReleaseListProps) => {
  if (similarReleases.length > 0) {
    return (
      <div
        ref={listRef}
        className={classNames(
          styles.releasesList,
          classNames({
            [styles.releasesListInline]: variant === "inline",
            [styles.releasesListAside]: variant !== "inline",
          }),
        )}
      >
        {similarReleases.map((similarRelease) => (
          <ReleaseSimilarReleaseItem
            key={similarRelease.instance_id}
            release={similarRelease}
            {...definedProps({ onReleaseClick })}
          />
        ))}
      </div>
    );
  }

  if (showSimilarEmpty) {
    return (
      <p
        className={styles.emptyState}
        data-testid="fmdReleaseSimilarSidebarEmpty"
      >
        {RELEASE_SIMILAR_SIDEBAR_EMPTY_MESSAGE}
      </p>
    );
  }

  return (
    <div
      className={styles.loadingState}
      data-testid="fmdReleaseSimilarSidebarLoading"
    >
      <PageLoader message="Loading similar releases..." />
    </div>
  );
};
