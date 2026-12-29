"use client";

import classNames from "classnames";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { BackToTop } from "src/components/BackToTop/BackToTop.component";
import { CollectionCommandPalette } from "src/components/CollectionCommandPalette/CollectionCommandPalette.component";
import { Page } from "src/components/Page/Page.component";
import { CollectionPlaybackPageShell } from "src/components/PlaybackPageShell/CollectionPlaybackPageShell.component";
import {
  COLLECTION_PAGE_TITLE,
  COLLECTION_SIDE_PANEL_LABEL,
} from "src/constants/accessibilityLabels.constants";
import { BELOW_DESKTOP_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import { useAuth } from "src/context/auth.context";
import {
  CollectionReleaseModalClickProvider,
  useCollectionReleaseOpenHandler,
} from "src/context/collectionReleaseModalClick.context";
import { useCrate } from "src/context/crate.context";
import { useIsMiniPlayerVisible } from "src/context/releasePlayback.context";
import { usePlaylistsQuery } from "src/hooks/queries/usePlaylistsQuery";
import { useAllReleases } from "src/hooks/useFilterAtoms.hook";
import { useFilterViews } from "src/hooks/useFilterViews.hook";
import { useIsClient } from "src/hooks/useIsClient.hook";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import { useOfferPendingFiltersRestore } from "src/hooks/useOfferPendingFiltersRestore.hook";
import { useRedirectIfUnauthenticated } from "src/hooks/useRedirectIfUnauthenticated.hook";
import { useReleasesClient } from "src/hooks/useReleasesClient.hook";
import { useReleasesLoadingViewMode } from "src/hooks/useReleasesLoadingViewMode.hook";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import type { PlaylistSummary } from "src/types/playlist.types";
import { EmptyState } from "src/ui/EmptyState/EmptyState.component";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { shouldShowCollectionGridPagination } from "src/utils/collectionGridPagination";
import { definedProps } from "src/utils/definedProps";
import { readLastPlayedPlaylistId } from "src/utils/lastPlayedPlaylistStorage";
import { resolveReleasesEmptyState } from "src/utils/releasesEmptyState";
import { resolveActivePlaylistId } from "src/utils/resolveActivePlaylistId";
import { CollectionGridPagination } from "./CollectionGridPagination.component";
import { CollectionLoadErrorPanel } from "./CollectionLoadErrorPanel.component";
import { CollectionReleaseModalLayer } from "./CollectionReleaseModalLayer.component";
import { LoadingTrigger } from "./LoadingTrigger.component";
import styles from "./ReleasesClient.module.css";
import { ReleasesCollectionSidePanel } from "./ReleasesCollectionSidePanel.component";
import { ReleasesGrid } from "./ReleasesGrid.component";
import { ReleasesHeader } from "./ReleasesHeader.component";
import { ReleasesPageLoading } from "./ReleasesPageLoading.component";
import { ReleasesSkeleton } from "./ReleasesSkeleton.component";
import { showCollectionSideColumn } from "./releasesCollectionSidePanel.utils";

const EMPTY_PLAYLIST_SUMMARIES: PlaylistSummary[] = [];
const showCollectionLoadError = ({
  hasError,
  isFetchingNextPage,
  isLoading,
}: {
  hasError: boolean;
  isFetchingNextPage: boolean;
  isLoading: boolean;
}) => hasError && !isLoading && !isFetchingNextPage;
const ReleasesClientContent = () => {
  const { shouldRedirectHome, isCheckingAuth } = useRedirectIfUnauthenticated();
  const {
    isDrawerOpen,
    toggleDrawer,
    sidePanel,
    isSidePanelDefaultPending,
    selectSidePanel,
    openPlaylistsDrawer,
    selectedReleases,
    crates,
    activeCrateId,
  } = useCrate();
  const {
    state: { userId, username },
  } = useAuth();
  const { data: playlistsData } = usePlaylistsQuery({
    userId,
    enabled: Boolean(userId),
  });
  const playlists = playlistsData ?? EMPTY_PLAYLIST_SUMMARIES;
  const isClient = useIsClient();
  const isMiniPlayerVisible = useIsMiniPlayerVisible();
  const showSidePanel = showCollectionSideColumn({
    isDrawerOpen,
    isClient,
  });
  const activeCrate = crates.find((c) => c.id === activeCrateId);
  const crateName = activeCrate?.name;
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const hydratedPlaylistUserRef = useRef<string | null>(null);
  const lastPlayedPlaylistId = userId ? readLastPlayedPlaylistId(userId) : null;
  useEffect(() => {
    if (!userId) {
      hydratedPlaylistUserRef.current = null;
      setActivePlaylistId(null);
      return;
    }
    if (playlists.length === 0) {
      return;
    }
    if (hydratedPlaylistUserRef.current !== userId) {
      hydratedPlaylistUserRef.current = userId;
      setActivePlaylistId(
        resolveActivePlaylistId({
          playlists,
          activePlaylistId: null,
          lastPlayedPlaylistId: readLastPlayedPlaylistId(userId),
        }),
      );
      return;
    }
    setActivePlaylistId((current) => {
      if (current && playlists.some((playlist) => playlist.id === current)) {
        return current;
      }
      return resolveActivePlaylistId({
        playlists,
        activePlaylistId: current,
        lastPlayedPlaylistId: readLastPlayedPlaylistId(userId),
      });
    });
  }, [playlists, userId]);
  const handleActivePlaylistIdChange = useCallback(
    (playlistId: string | null) => {
      setActivePlaylistId(playlistId);
    },
    [],
  );
  const handleAfterPlaylistCreate = useCallback(
    (playlistId: string) => {
      setActivePlaylistId(playlistId);
      openPlaylistsDrawer();
    },
    [openPlaylistsDrawer],
  );
  const activePlaylist = playlists.find(
    (playlist) => playlist.id === activePlaylistId,
  );
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null>(null);
  const setMainContentNode = useCallback((node: HTMLElement | null) => {
    setScrollRoot(node);
  }, []);
  const loadingView = useReleasesLoadingViewMode();
  const {
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    hasError,
    error,
    queryError,
    hasReleases,
    showAllLoadedMessage,
    visibleReleases,
    releaseCount,
    isRandomMode,
    randomRelease,
    isMobile,
    currentView,
    visibleCountResetKey,
    isFilterPending,
    pageIndex,
    pageCount,
    pageSize,
    canGoPrev,
    canGoNext,
    goToPrevPage,
    goToNextPage,
    goToPageIndex,
    isOnLaterGridPage,
    sortedFilteredReleases,
    handleViewChange,
    handleRandomClick,
    handleExitRandomMode,
  } = useReleasesClient({
    scrollElement: scrollRoot,
  });
  const allReleases = useAllReleases();
  const { hasActiveFilters } = useFilterViews();
  const releasesEmptyState = resolveReleasesEmptyState({
    allReleaseCount: allReleases.length,
    hasActiveFilters,
    isRandomMode,
  });
  const handleReleaseClick = useCollectionReleaseOpenHandler();
  const allReleasesLoaded = !(isLoading || hasNextPage || isFetchingNextPage);
  const isBelowDesktopLayout = useMediaQuery(BELOW_DESKTOP_LAYOUT_MEDIA_QUERY);
  const showReleasesHeader =
    (hasReleases || !allReleasesLoaded) &&
    !(isBelowDesktopLayout && currentView === "random");
  const showGridPagination = shouldShowCollectionGridPagination(
    releaseCount,
    isRandomMode,
  );
  const gridPaginationBindings = showGridPagination
    ? {
        pageIndex,
        pageCount,
        pageSize,
        totalCount: releaseCount,
        canGoPrev,
        canGoNext,
        isOnLaterGridPage,
        onPrevPage: goToPrevPage,
        onNextPage: goToNextPage,
        onGoToPage: goToPageIndex,
      }
    : undefined;
  useOfferPendingFiltersRestore(allReleasesLoaded);
  if (shouldRedirectHome) {
    return null;
  }
  if (isCheckingAuth) {
    return <ReleasesPageLoading />;
  }
  if (
    showCollectionLoadError({
      hasError,
      isFetchingNextPage,
      isLoading,
    })
  ) {
    return (
      <Page>
        <CollectionPlaybackPageShell
          allReleasesLoaded={false}
          currentPage="releases"
        >
          <CollectionLoadErrorPanel error={queryError ?? error} />
        </CollectionPlaybackPageShell>
      </Page>
    );
  }

  let fabMainLabel: ReactNode = <span>Playlist</span>;
  if (sidePanel === "crates") {
    fabMainLabel = crateName ? <span>{crateName}</span> : <span>Crate</span>;
  } else if (activePlaylist) {
    fabMainLabel = <span>{activePlaylist.name}</span>;
  }

  let releasesWorkspaceBody: ReactNode;
  if (hasReleases) {
    releasesWorkspaceBody = (
      <div
        key={`${currentView}-${visibleCountResetKey}`}
        {...definedProps({
          "aria-busy": isFilterPending ? true : undefined,
        })}
        aria-live="polite"
      >
        <ReleasesGrid
          releases={visibleReleases}
          view={currentView}
          isMobile={isMobile}
          isRandomMode={isRandomMode}
          onExitRandomMode={handleExitRandomMode}
          onRandomClick={handleRandomClick}
          onReleaseClick={handleReleaseClick}
          randomRelease={randomRelease}
          gridRemountKey={visibleCountResetKey}
          sidebarOpen={showSidePanel}
        />
      </div>
    );
  } else if (!allReleasesLoaded) {
    releasesWorkspaceBody = (
      <ReleasesSkeleton isMobile={isMobile} view={loadingView} />
    );
  } else {
    releasesWorkspaceBody = (
      <EmptyState
        variant="page"
        title={releasesEmptyState.title}
        description={releasesEmptyState.description}
      />
    );
  }

  return (
    <Page>
      <CollectionPlaybackPageShell
        allReleasesLoaded={allReleasesLoaded}
        currentPage="releases"
        mainClassName={styles.shellMain}
        scrollElement={scrollRoot}
        overlays={
          <>
            {isMobile &&
            (sidePanel === "crates"
              ? activeCrateId
              : activePlaylistId || playlists.length > 0) ? (
              <button
                type="button"
                className={classNames(
                  focusRingStyles.focusring,
                  styles.crateFab,
                )}
                data-testid="fmdReleaseSidePanelFab"
                onClick={toggleDrawer}
                aria-expanded={isDrawerOpen}
              >
                <div className={styles.fabContent}>
                  <div className={styles.fabMain}>
                    <span className={styles.fabMainContent}>
                      {fabMainLabel}
                    </span>
                    <span className={styles.fabCount}>
                      {sidePanel === "crates"
                        ? selectedReleases.length
                        : (activePlaylist?.trackCount ?? 0)}
                    </span>
                  </div>
                </div>
              </button>
            ) : null}
            <BackToTop />
            <CollectionReleaseModalLayer
              collectionUsername={username}
              fallbackReleases={sortedFilteredReleases}
            />
          </>
        }
      >
        <div
          className={classNames(styles.container, {
            [styles.withSidebar]: showSidePanel,
          })}
          data-releases-workspace
        >
          <div className={styles.workspaceRow}>
            <main
              ref={setMainContentNode}
              className={styles.mainContent}
              data-releases-scroll-root
              aria-labelledby="collection-page-title"
            >
              <h1
                id="collection-page-title"
                className={accessibilityStyles.visuallyHidden}
              >
                {COLLECTION_PAGE_TITLE}
              </h1>
              <h2 className={accessibilityStyles.visuallyHidden}>
                Your releases
              </h2>
              {showReleasesHeader ? (
                <ReleasesHeader
                  releaseCount={releaseCount}
                  isCollectionLoading={!allReleasesLoaded}
                  showAllLoadedMessage={showAllLoadedMessage}
                  isRandomMode={isRandomMode}
                  currentView={currentView}
                  onViewChange={handleViewChange}
                  onRandomClick={handleRandomClick}
                  sidePanel={sidePanel}
                  isSidePanelOpen={isDrawerOpen}
                  onSelectSidePanel={selectSidePanel}
                  deferSidePanelHighlight={isSidePanelDefaultPending}
                  {...definedProps({
                    gridPagination: gridPaginationBindings,
                    randomModePoolCount: isRandomMode
                      ? sortedFilteredReleases.length
                      : undefined,
                  })}
                />
              ) : null}

              {releasesWorkspaceBody}

              {gridPaginationBindings ? (
                <CollectionGridPagination {...gridPaginationBindings} />
              ) : null}

              {showGridPagination ? null : (
                <LoadingTrigger isFetchingNextPage={isFetchingNextPage} />
              )}
            </main>

            <aside
              className={styles.sidebar}
              aria-label={COLLECTION_SIDE_PANEL_LABEL}
            >
              <ReleasesCollectionSidePanel
                isClient={isClient}
                isDrawerOpen={isDrawerOpen}
                isSidePanelDefaultPending={isSidePanelDefaultPending}
                sidePanel={sidePanel}
                onReleaseClick={handleReleaseClick}
                aboveMiniPlayer={isMiniPlayerVisible}
                activePlaylistId={activePlaylistId}
                onActivePlaylistIdChange={handleActivePlaylistIdChange}
                lastPlayedPlaylistId={lastPlayedPlaylistId}
                onAfterPlaylistCreate={handleAfterPlaylistCreate}
              />
            </aside>
          </div>
        </div>
      </CollectionPlaybackPageShell>
      <CollectionCommandPalette />
    </Page>
  );
};
const ReleasesClient = () => {
  return (
    <CollectionReleaseModalClickProvider>
      <ReleasesClientContent />
    </CollectionReleaseModalClickProvider>
  );
};
export default ReleasesClient;
