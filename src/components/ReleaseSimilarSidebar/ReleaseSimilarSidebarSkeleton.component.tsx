"use client";

import classNames from "classnames";
import crateItemStyles from "src/components/CrateDrawerReleaseItem/CrateDrawerReleaseItem.module.css";
import similarItemStyles from "src/components/ReleaseSimilarReleaseItem/ReleaseSimilarReleaseItem.module.css";
import stackStyles from "src/styles/modules/vertical-action-stack.module.css";
import sidebarStyles from "./ReleaseSimilarSidebar.module.css";
import skeletonStyles from "./ReleaseSimilarSidebarSkeleton.module.css";

const SKELETON_ROWS = [
  {
    key: "a",
    titleWidthClass: skeletonStyles.pulseBarTitle,
  },
  {
    key: "b",
    titleWidthClass: skeletonStyles.pulseBarTitleMedium,
  },
  {
    key: "c",
    titleWidthClass: skeletonStyles.pulseBarTitle,
  },
  {
    key: "d",
    titleWidthClass: skeletonStyles.pulseBarTitleMedium,
  },
  {
    key: "e",
    titleWidthClass: skeletonStyles.pulseBarTitle,
  },
] as const;

type ReleaseSimilarSidebarSkeletonProps = {
  variant: "aside" | "inline";
};

type ReleaseSimilarSidebarSkeletonRowProps = {
  titleWidthClass: string;
};

const ReleaseSimilarSidebarSkeletonRow = ({
  titleWidthClass,
}: ReleaseSimilarSidebarSkeletonRowProps) => (
  <div
    className={classNames(crateItemStyles.listItem, similarItemStyles.listItem)}
    aria-hidden
  >
    <div
      className={classNames(
        crateItemStyles.listItemMain,
        similarItemStyles.listItemMain,
      )}
    >
      <div
        className={classNames(
          crateItemStyles.itemImage,
          similarItemStyles.itemImage,
        )}
      >
        <div className={skeletonStyles.pulseImage} />
      </div>
      <div
        className={classNames(
          crateItemStyles.itemContent,
          similarItemStyles.itemContent,
        )}
      >
        <span
          className={classNames(
            similarItemStyles.itemTextLine,
            crateItemStyles.itemArtist,
          )}
        >
          <span
            className={classNames(
              skeletonStyles.pulseBar,
              skeletonStyles.pulseBarArtist,
            )}
          />
        </span>
        <span
          className={classNames(
            similarItemStyles.itemTextLine,
            crateItemStyles.itemTitle,
          )}
        >
          <span
            className={classNames(skeletonStyles.pulseBar, titleWidthClass)}
          />
        </span>
        <span
          className={classNames(
            similarItemStyles.itemTextLine,
            similarItemStyles.itemMeta,
          )}
        >
          <span
            className={classNames(
              skeletonStyles.pulseBar,
              skeletonStyles.pulseBarMeta,
            )}
          />
        </span>
      </div>
    </div>
    <div
      className={classNames(
        crateItemStyles.listItemActions,
        similarItemStyles.listItemActions,
      )}
    >
      <div className={stackStyles.overlayActions}>
        <div className={stackStyles.overlayActionSlot}>
          <div className={skeletonStyles.pulseActionHost}>
            <span className={skeletonStyles.pulseActionIcon} />
          </div>
        </div>
      </div>
    </div>
  </div>
);

export const ReleaseSimilarSidebarSkeleton = ({
  variant,
}: ReleaseSimilarSidebarSkeletonProps) => (
  <div
    className={classNames(sidebarStyles.releasesList, {
      [sidebarStyles.releasesListInline]: variant === "inline",
      [sidebarStyles.releasesListAside]: variant !== "inline",
    })}
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label="Loading similar releases"
    data-testid="fmdReleaseSimilarSidebarSkeleton"
  >
    {SKELETON_ROWS.map(({ key, titleWidthClass }) => (
      <ReleaseSimilarSidebarSkeletonRow
        key={key}
        titleWidthClass={titleWidthClass}
      />
    ))}
  </div>
);
