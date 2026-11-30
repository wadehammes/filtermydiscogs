"use client";

import { useCallback, useEffect, useState } from "react";
import { AppPageLoading } from "src/components/AppPageLoading/AppPageLoading.component";
import { EmptyState } from "src/components/EmptyState/EmptyState.component";
import MosaicControls from "src/components/MosaicClient/MosaicControls.component";
import MosaicItem from "src/components/MosaicClient/MosaicItem.component";
import { Page } from "src/components/Page/Page.component";
import { CollectionPlaybackPageShell } from "src/components/PlaybackPageShell/CollectionPlaybackPageShell.component";
import { ReleaseModalLazyOverlay } from "src/components/ReleaseModal/ReleaseModalLazyOverlay.component";
import { MOSAIC_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { MOSAIC_CONSTANTS } from "src/constants/mosaic";
import { useAuth } from "src/context/auth.context";
import { FiltersActionTypes } from "src/context/filters.context";
import { useRegisterPlaybackReleaseClick } from "src/context/playbackReleaseClick.context";
import { ViewActionTypes } from "src/context/view.context";
import { useCollectionLoadState } from "src/hooks/useCollectionData.hook";
import {
  useAllReleases,
  useFiltersDispatch,
  useIsRandomMode,
  useSortedFilteredReleases,
} from "src/hooks/useFilterAtoms.hook";
import { useGridDimensions } from "src/hooks/useGridDimensions.hook";
import { useMosaicGenerator } from "src/hooks/useMosaicGenerator.hook";
import { useMosaicGridIdleMount } from "src/hooks/useMosaicGridIdleMount.hook";
import { useMosaicVisibleTileIndices } from "src/hooks/useMosaicVisibleTileIndices.hook";
import { useNeedsCollectionLoad } from "src/hooks/useNeedsCollectionLoad.hook";
import { useRedirectIfUnauthenticated } from "src/hooks/useRedirectIfUnauthenticated.hook";
import { useLocalSelectedReleaseModal } from "src/hooks/useSelectedReleaseModal.hook";
import { useCurrentView, useViewDispatch } from "src/hooks/useViewAtoms.hook";
import styles from "./MosaicClient.module.css";

const MosaicClient = () => {
  const { state: authState } = useAuth();
  const { shouldRedirectHome, isCheckingAuth } = useRedirectIfUnauthenticated();
  const allReleases = useAllReleases();
  const {
    isLoading: collectionLoading,
    hasNextPage,
    isFetchingNextPage,
  } = useCollectionLoadState();
  const needsCollectionLoad = useNeedsCollectionLoad({
    isLoading: collectionLoading,
    hasNextPage,
    isFetchingNextPage,
  });
  const showLoading = isCheckingAuth || needsCollectionLoad;
  const currentView = useCurrentView();
  const viewDispatch = useViewDispatch();
  const filtersDispatch = useFiltersDispatch();
  const isRandomMode = useIsRandomMode();
  useEffect(() => {
    if (currentView === "random") {
      viewDispatch({
        type: ViewActionTypes.SetView,
        payload: "card",
      });
    }
  }, [currentView, viewDispatch]);
  useEffect(() => {
    if (isRandomMode) {
      filtersDispatch({
        type: FiltersActionTypes.ToggleRandomMode,
        payload: undefined,
      });
    }
  }, [isRandomMode, filtersDispatch]);
  const [imageFormat, setImageFormat] = useState<"jpeg" | "png">(
    MOSAIC_CONSTANTS.DEFAULT_FORMAT,
  );
  const imageQuality = 90;
  const [aspectRatio, setAspectRatio] =
    useState<keyof typeof MOSAIC_CONSTANTS.ASPECT_RATIOS>("SQUARE");
  const releasesToDisplay = useSortedFilteredReleases();
  const { selectedRelease, handleReleaseClick, handleCloseModal } =
    useLocalSelectedReleaseModal({
      collectionUsername: authState.username,
      fallbackReleases: releasesToDisplay,
    });
  useRegisterPlaybackReleaseClick(handleReleaseClick);
  const gridDimensions = useGridDimensions({
    itemCount: releasesToDisplay.length,
  });
  const { isGenerating, generationProgress, canvasRef, downloadMosaic } =
    useMosaicGenerator({
      releases: releasesToDisplay,
      imageFormat,
      imageQuality,
      aspectRatio,
    });
  const mountMosaicGrid = useMosaicGridIdleMount(
    !showLoading && releasesToDisplay.length > 0,
  );
  const [mosaicScrollContainer, setMosaicScrollContainer] =
    useState<HTMLDivElement | null>(null);
  const mosaicScrollContainerRef = useCallback(
    (node: HTMLDivElement | null) => {
      setMosaicScrollContainer(node);
    },
    [],
  );
  const visibleTileIndices = useMosaicVisibleTileIndices(
    mosaicScrollContainer,
    {
      cols: gridDimensions.cols,
      cellSize: gridDimensions.cellSize,
      itemCount: releasesToDisplay.length,
      enabled:
        mountMosaicGrid &&
        gridDimensions.cols > 0 &&
        gridDimensions.cellSize > 0,
    },
  );
  if (shouldRedirectHome) {
    return null;
  }
  if (showLoading) {
    return <AppPageLoading currentPage="mosaic" />;
  }
  if (releasesToDisplay.length === 0) {
    return (
      <Page>
        <CollectionPlaybackPageShell allReleasesLoaded currentPage="mosaic">
          <EmptyState
            variant="page"
            title="No releases to display"
            description={
              allReleases.length === 0
                ? "Your collection appears to be empty"
                : "No releases match your current filters. Try adjusting your filter settings."
            }
          />
        </CollectionPlaybackPageShell>
      </Page>
    );
  }
  return (
    <Page>
      <CollectionPlaybackPageShell
        allReleasesLoaded
        currentPage="mosaic"
        overlays={
          <ReleaseModalLazyOverlay
            release={selectedRelease}
            onClose={handleCloseModal}
            onReleaseClick={handleReleaseClick}
          />
        }
      >
        <main className={styles.container} aria-label={MOSAIC_PAGE_MAIN_LABEL}>
          <div className={styles.header}>
            <h1 id="mosaic-page-title">Album Mosaic</h1>
            <p
              role="status"
              aria-live="polite"
              aria-label={
                releasesToDisplay.length === allReleases.length
                  ? `Showing all ${releasesToDisplay.length} releases from your collection`
                  : `Showing ${releasesToDisplay.length} filtered releases from your collection`
              }
            >
              {releasesToDisplay.length === allReleases.length
                ? `Showing all ${releasesToDisplay.length} releases from your collection`
                : `Showing ${releasesToDisplay.length} filtered releases from your collection`}
            </p>

            <MosaicControls
              imageFormat={imageFormat}
              aspectRatio={aspectRatio}
              isGenerating={isGenerating}
              generationProgress={generationProgress}
              onFormatChange={setImageFormat}
              onAspectRatioChange={setAspectRatio}
              onDownload={downloadMosaic}
            />

            <div
              ref={mosaicScrollContainerRef}
              className={styles.mosaicContainer}
              aria-busy={!mountMosaicGrid}
            >
              {mountMosaicGrid &&
                gridDimensions.cols > 0 &&
                gridDimensions.cellSize &&
                gridDimensions.cellSize > 0 && (
                  <div
                    className={styles.mosaicGrid}
                    style={{
                      gridTemplateColumns: `repeat(${gridDimensions.cols}, ${gridDimensions.cellSize}px)`,
                      gridTemplateRows: `repeat(${gridDimensions.rows}, ${gridDimensions.cellSize}px)`,
                      maxWidth: "100%",
                    }}
                  >
                    {visibleTileIndices.map((index) => {
                      const release = releasesToDisplay[index];
                      if (!release) {
                        return null;
                      }
                      const gridColumn = (index % gridDimensions.cols) + 1;
                      const gridRow =
                        Math.floor(index / gridDimensions.cols) + 1;
                      return (
                        <MosaicItem
                          key={release.instance_id}
                          release={release}
                          totalReleases={releasesToDisplay.length}
                          onReleaseClick={handleReleaseClick}
                          gridColumn={gridColumn}
                          gridRow={gridRow}
                        />
                      );
                    })}
                  </div>
                )}
            </div>

            <canvas
              ref={canvasRef}
              style={{
                display: "none",
              }}
            />
          </div>
        </main>
      </CollectionPlaybackPageShell>
    </Page>
  );
};
export default MosaicClient;
