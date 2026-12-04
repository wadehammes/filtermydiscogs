"use client";

import { useAtomValue, useSetAtom } from "jotai";
import { useLayoutEffect, useRef } from "react";
import {
  allReleasesAtom,
  applyPendingFiltersRestoreAtom,
  collectionFiltersActiveAtom,
  dismissPendingFiltersRestoreAtom,
  pendingFiltersRestoreAtom,
} from "src/atoms/filters.atoms";
import {
  dismissPendingFiltersRestoreToast,
  showPendingFiltersRestoreToast,
} from "src/components/PendingFiltersRestoreOffer/pendingFiltersRestoreToast";
import { usePlaybackPageScrollLockCountRef } from "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook";
import { usePersistUserPreferences } from "src/hooks/usePersistUserPreferences.hook";
import type { PersistedFiltersState } from "src/types/filters.types";
import { computeFilterDerivedState } from "src/utils/computeFilterDerivedState";
import { getFilterPersistenceEnabled } from "src/utils/filterPersistence";
import {
  defaultPersistedFilters,
  persistedFiltersEqual,
} from "src/utils/filtersStorage";
import { markFiltersPendingPersist } from "src/utils/userPreferencesSyncState";

export const useOfferPendingFiltersRestore = (enabled: boolean) => {
  const pendingRestore = useAtomValue(pendingFiltersRestoreAtom);
  const collectionFiltersActive = useAtomValue(collectionFiltersActiveAtom);
  const allReleases = useAtomValue(allReleasesAtom);
  const applyPendingRestore = useSetAtom(applyPendingFiltersRestoreAtom);
  const dismissPendingRestore = useSetAtom(dismissPendingFiltersRestoreAtom);
  const { persistPreferences } = usePersistUserPreferences();
  const scrollLockCountRef = usePlaybackPageScrollLockCountRef();
  const offeredPendingRef = useRef<PersistedFiltersState | null>(null);

  useLayoutEffect(
    () => () => {
      dismissPendingFiltersRestoreToast();
    },
    [],
  );

  useLayoutEffect(() => {
    if (!enabled) {
      dismissPendingFiltersRestoreToast();
      return;
    }

    if (scrollLockCountRef.current > 0) {
      dismissPendingFiltersRestoreToast();
      return;
    }

    if (!(collectionFiltersActive && pendingRestore)) {
      if (!pendingRestore) {
        offeredPendingRef.current = null;
        dismissPendingFiltersRestoreToast();
      }
      return;
    }

    if (
      offeredPendingRef.current &&
      persistedFiltersEqual(offeredPendingRef.current, pendingRestore)
    ) {
      return;
    }

    offeredPendingRef.current = pendingRestore;

    const { filteredReleases } = computeFilterDerivedState({
      releases: allReleases,
      selectedStyles: pendingRestore.selectedStyles,
      selectedYears: pendingRestore.selectedYears,
      selectedFormats: pendingRestore.selectedFormats,
      searchQuery: pendingRestore.searchQuery,
      styleOperator: pendingRestore.styleOperator,
      formatOperator: pendingRestore.formatOperator,
      yearOperator: pendingRestore.yearOperator,
    });

    showPendingFiltersRestoreToast({
      totalCount: allReleases.length,
      filteredCount: filteredReleases.length,
      onApply: () => {
        applyPendingRestore();
        dismissPendingFiltersRestoreToast();
        offeredPendingRef.current = null;
      },
      onDismiss: () => {
        dismissPendingRestore();
        if (getFilterPersistenceEnabled()) {
          markFiltersPendingPersist(defaultPersistedFilters);
          persistPreferences({ filters: defaultPersistedFilters });
        }
        dismissPendingFiltersRestoreToast();
        offeredPendingRef.current = null;
      },
    });
  }, [
    allReleases,
    applyPendingRestore,
    collectionFiltersActive,
    dismissPendingRestore,
    enabled,
    pendingRestore,
    persistPreferences,
    scrollLockCountRef,
  ]);
};
