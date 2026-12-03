import { clearSimilarModalPoolSessionCache } from "src/components/ReleaseModal/similarModalPoolCache";
import { clearSimilarReleasesPageIndexByAnchor } from "src/components/ReleaseModal/useSimilarReleasesPageState.hook";
import {
  LEGACY_COMMUNITY_RATINGS_STORAGE_KEY,
  PLAYBACK_DOCK_BAR_COLLAPSED_STORAGE_KEY,
  RELEASES_TABLE_LAYOUT_STORAGE_KEY,
  SELECTED_RELEASES_STORAGE_KEY,
  THEME_STORAGE_KEY,
  USERNAME_STORAGE_KEY,
  VIEW_STATE_STORAGE_KEY,
} from "src/constants/storageKeys";
import { clearAnalyticsConsentChoice } from "src/utils/analyticsConsentStorage";
import { clearPersistedCollectionCaches } from "src/utils/collectionCacheStorage";
import { clearAllCollectionCommandPromptHistories } from "src/utils/collectionCommandPromptHistory";
import { clearStoredCollectionItemCounts } from "src/utils/collectionItemCountStorage";
import {
  PERSIST_FILTERS_STORAGE_KEY,
  resetFilterPersistenceCache,
} from "src/utils/filterPersistence";
import { clearPersistedFilters } from "src/utils/filtersStorage";
import { clearAllLastPlayedPlaylistIds } from "src/utils/lastPlayedPlaylistStorage";
import { clearPlaybackDockVolume } from "src/utils/playbackDockVolumeStorage";
import { clearPlaybackVideoIntroSeen } from "src/utils/playbackVideoIntroStorage";
import { clearPersistedReleasePlayback } from "src/utils/releasePlaybackStorage";
import { clearThemePreferenceCookie } from "src/utils/themePreferenceCookie";

export const clearClientStoredData = (): void => {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.removeItem(SELECTED_RELEASES_STORAGE_KEY);
  localStorage.removeItem(USERNAME_STORAGE_KEY);
  localStorage.removeItem(THEME_STORAGE_KEY);
  clearThemePreferenceCookie();
  localStorage.removeItem(VIEW_STATE_STORAGE_KEY);
  localStorage.removeItem(RELEASES_TABLE_LAYOUT_STORAGE_KEY);
  localStorage.removeItem(PLAYBACK_DOCK_BAR_COLLAPSED_STORAGE_KEY);
  localStorage.removeItem(LEGACY_COMMUNITY_RATINGS_STORAGE_KEY);
  localStorage.removeItem(PERSIST_FILTERS_STORAGE_KEY);
  resetFilterPersistenceCache();
  clearPersistedFilters();
  clearStoredCollectionItemCounts();
  void clearPersistedCollectionCaches();
  clearPersistedReleasePlayback();
  clearPlaybackVideoIntroSeen();
  clearPlaybackDockVolume();
  clearAllLastPlayedPlaylistIds();
  clearAnalyticsConsentChoice();
  clearSimilarModalPoolSessionCache();
  clearSimilarReleasesPageIndexByAnchor();
  clearAllCollectionCommandPromptHistories();
};
