import {
  useCallback,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useMemo,
} from "react";
import { trackViewModeChanged } from "src/analytics/productAnalyticsEvents";
import { usePlaybackPageScrollElement } from "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook";
import { COMPACT_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import { FiltersActionTypes } from "src/context/filters.context";
import { ViewActionTypes } from "src/context/view.context";
import { useCollectionLoadState } from "src/hooks/useCollectionData.hook";
import { useCollectionGridPagination } from "src/hooks/useCollectionGridPagination.hook";
import {
  useFilteredReleases,
  useFiltersDispatch,
  useFormatOperator,
  useIsRandomMode,
  useIsSearching,
  useRandomRelease,
  useSearchQuery,
  useSelectedFormats,
  useSelectedSort,
  useSelectedSortSecondary,
  useSelectedStyles,
  useSelectedYears,
  useSortedFilteredReleases,
  useStyleOperator,
  useYearOperator,
} from "src/hooks/useFilterAtoms.hook";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import { useReleasesDisplay } from "src/hooks/useReleasesDisplay.hook";
import {
  useCurrentView,
  usePreviousView,
  useViewDispatch,
} from "src/hooks/useViewAtoms.hook";
import type { DiscogsRelease } from "src/types";
import { sliceCollectionGridPageReleases } from "src/utils/collectionGridPagination";

interface UseReleasesClientOptions {
  scrollElement?: HTMLElement | null;
}

export const useReleasesClient = ({
  scrollElement: scrollElementOverride,
}: UseReleasesClientOptions = {}) => {
  const currentView = useCurrentView();
  const previousView = usePreviousView();
  const viewDispatch = useViewDispatch();
  const filtersDispatch = useFiltersDispatch();
  const filteredReleases = useFilteredReleases();
  const isRandomMode = useIsRandomMode();
  const isSearching = useIsSearching();
  const deferredFilteredReleases = useDeferredValue(filteredReleases);
  const isFilterPending =
    !isRandomMode &&
    isSearching &&
    filteredReleases !== deferredFilteredReleases;
  const randomRelease = useRandomRelease();
  const sortedFilteredReleases = useSortedFilteredReleases();
  const searchQuery = useSearchQuery();
  const selectedSort = useSelectedSort();
  const selectedSortSecondary = useSelectedSortSecondary();
  const selectedStyles = useSelectedStyles();
  const selectedYears = useSelectedYears();
  const selectedFormats = useSelectedFormats();
  const styleOperator = useStyleOperator();
  const formatOperator = useFormatOperator();
  const yearOperator = useYearOperator();
  const isMobile = useMediaQuery(COMPACT_LAYOUT_MEDIA_QUERY);

  const { isLoading, hasNextPage, isFetchingNextPage, queryError } =
    useCollectionLoadState();
  const { error, hasReleases, hasError } = useReleasesDisplay();
  const contextScrollElement = usePlaybackPageScrollElement();
  const scrollElement = scrollElementOverride ?? contextScrollElement;

  const releaseCount = filteredReleases.length;

  const gridSourceReleases =
    isRandomMode || !isSearching ? filteredReleases : deferredFilteredReleases;

  const visibleCountResetKey = useMemo(
    () =>
      [
        formatOperator,
        isRandomMode,
        searchQuery,
        selectedFormats.join("\0"),
        selectedSort,
        selectedSortSecondary,
        selectedStyles.join("\0"),
        selectedYears.join("\0"),
        styleOperator,
        yearOperator,
      ].join("\u001f"),
    [
      formatOperator,
      isRandomMode,
      searchQuery,
      selectedFormats,
      selectedSort,
      selectedSortSecondary,
      selectedStyles,
      selectedYears,
      styleOperator,
      yearOperator,
    ],
  );

  const {
    pageIndex,
    pageCount,
    pageSize,
    showAllLoadedMessage,
    canGoPrev,
    canGoNext,
    goToPrevPage,
    goToNextPage,
    goToPageIndex,
    isOnLaterGridPage,
  } = useCollectionGridPagination({
    scrollElement,
    gridSourceLength: gridSourceReleases.length,
    pageResetKey: visibleCountResetKey,
    hasNextPage,
    isFetchingNextPage,
    hasReleases,
  });

  const visibleReleases = sliceCollectionGridPageReleases(
    filteredReleases,
    pageIndex,
    isRandomMode,
    isSearching,
    deferredFilteredReleases,
  );

  useEffect(() => {
    if (isMobile && currentView === "list") {
      viewDispatch({
        type: ViewActionTypes.SetView,
        payload: "card",
      });
    }
  }, [isMobile, currentView, viewDispatch]);

  useEffect(() => {
    if (!isRandomMode && currentView === "random") {
      const nextView =
        previousView === "list" ? "card" : previousView || "card";
      viewDispatch({
        type: ViewActionTypes.SetView,
        payload: nextView,
      });
    }
  }, [isRandomMode, currentView, previousView, viewDispatch]);

  const toggleRandomModeForView = useEffectEvent(
    (view: "card" | "list" | "random") => {
      if (view === "random") {
        filtersDispatch({
          type: FiltersActionTypes.ToggleRandomMode,
          payload: undefined,
        });
        return;
      }

      if (isRandomMode) {
        filtersDispatch({
          type: FiltersActionTypes.ToggleRandomMode,
          payload: undefined,
        });
      }
    },
  );

  const handleViewChange = useCallback(
    (view: "card" | "list" | "random") => {
      trackViewModeChanged(view);
      viewDispatch({
        type: ViewActionTypes.SetView,
        payload: view,
      });
      toggleRandomModeForView(view);
    },
    [viewDispatch],
  );

  const getRandomRelease = useCallback((releases: DiscogsRelease[]) => {
    if (releases.length === 0) {
      return null;
    }
    const randomIndex = Math.floor(Math.random() * releases.length);
    return releases[randomIndex] || null;
  }, []);

  const handleRandomClick = useCallback(() => {
    const nextRandomRelease = getRandomRelease(sortedFilteredReleases);
    if (nextRandomRelease) {
      filtersDispatch({
        type: FiltersActionTypes.SetRandomRelease,
        payload: nextRandomRelease,
      });
    }
  }, [sortedFilteredReleases, filtersDispatch, getRandomRelease]);

  const handleExitRandomMode = useCallback(() => {
    filtersDispatch({
      type: FiltersActionTypes.ToggleRandomMode,
      payload: undefined,
    });
  }, [filtersDispatch]);

  return {
    isLoading,
    hasNextPage,
    isFetchingNextPage,
    hasError,
    error,
    queryError,
    hasReleases,
    showAllLoadedMessage,

    filteredReleases,
    visibleReleases,
    releaseCount,
    isFilterPending,
    isRandomMode,
    randomRelease,

    isMobile,
    currentView,

    visibleCountResetKey,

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
  };
};
