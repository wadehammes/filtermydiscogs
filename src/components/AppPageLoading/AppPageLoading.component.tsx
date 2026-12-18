"use client";

import classNames from "classnames";
import type { ReactNode } from "react";
import { PageLoader } from "src/components/PageLoader/PageLoader.component";
import { CollectionPlaybackPageShell } from "src/components/PlaybackPageShell/CollectionPlaybackPageShell.component";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import styles from "./AppPageLoading.module.css";
import type { AppPage } from "./appPageLoadingMessages";
import { formatLoadingMessage } from "./appPageLoadingMessages";

const APP_PAGE_LOADING_TITLE_ID = "app-page-loading-title";

interface AppPageLoadingProps {
  currentPage: AppPage;
  allReleasesLoaded?: boolean;
  hideFilters?: boolean;
  loadedCount?: number;
  children?: ReactNode;
}

export const AppPageLoading = ({
  currentPage,
  allReleasesLoaded = false,
  hideFilters = false,
  loadedCount,
  children,
}: AppPageLoadingProps) => {
  const message = formatLoadingMessage(currentPage, loadedCount);
  const hasSkeleton = children != null;

  return (
    <CollectionPlaybackPageShell
      allReleasesLoaded={allReleasesLoaded}
      currentPage={currentPage}
      hideFilters={hideFilters}
    >
      <main
        aria-labelledby={APP_PAGE_LOADING_TITLE_ID}
        className={classNames(styles.content, {
          [styles.contentWithSkeleton]: hasSkeleton,
        })}
      >
        <h1
          id={APP_PAGE_LOADING_TITLE_ID}
          className={accessibilityStyles.visuallyHidden}
        >
          {message}
        </h1>
        {hasSkeleton ? (
          children
        ) : (
          <div className={styles.loaderArea}>
            <PageLoader message={message} size="3xl" />
          </div>
        )}
      </main>
    </CollectionPlaybackPageShell>
  );
};
