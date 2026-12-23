import { useCallback, useState } from "react";
import { BottomDrawer } from "src/components/BottomDrawer/BottomDrawer.component";
import { FiltersDrawer } from "src/components/FiltersDrawer/FiltersDrawer.component";
import { DEFAULT_COLLECTION_COMMAND_SHORTCUT } from "src/constants/collectionCommand.constants";
import { useAuth } from "src/context/auth.context";
import { useCollectionContext } from "src/context/collection.context";
import { FiltersActionTypes } from "src/context/filters.context";
import { useIsMiniPlayerVisible } from "src/context/releasePlayback.context";
import { ViewActionTypes } from "src/context/view.context";
import { useUserPreferencesQuery } from "src/hooks/queries/useUserPreferencesQuery";
import { useCloseMobileDrawerOnDesktop } from "src/hooks/useCloseMobileDrawerOnDesktop.hook";
import {
  useAppliedFilterCount,
  useFiltersDispatch,
  useIsRandomMode,
} from "src/hooks/useFilterAtoms.hook";
import { useListenBottomDrawerDismiss } from "src/hooks/useListenBottomDrawerDismiss.hook";
import { useViewDispatch } from "src/hooks/useViewAtoms.hook";
import { buildCollectionCommandOpenAriaLabel } from "src/utils/buildCollectionCommandOpenTooltip";
import { openCollectionCommandPalette } from "src/utils/collectionCommandPaletteBridge";
import styles from "./MobileMenu.module.css";
import { MobileMenuDrawerFooter } from "./MobileMenuDrawerFooter";
import { MobileMenuHeader } from "./MobileMenuHeader";
import { MobileMenuNav } from "./MobileMenuNav";

interface MobileMenuProps {
  currentPage?: string | undefined;
  showMosaic?: boolean;
  showReleases?: boolean;
  showDashboard?: boolean;
  showCrates?: boolean;
  showFilters?: boolean;
  isDisabled?: boolean;
}

export const MobileMenu = ({
  currentPage,
  showMosaic = true,
  showReleases = true,
  showDashboard = true,
  showCrates = true,
  showFilters = true,
  isDisabled = false,
}: MobileMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isFiltersDrawerOpen, setIsFiltersDrawerOpen] = useState(false);
  const isMiniPlayerVisible = useIsMiniPlayerVisible();
  const { logout, state: authState } = useAuth();
  const { state: collectionState } = useCollectionContext();
  const { fetchingCollection, collection, error } = collectionState;
  const filtersDispatch = useFiltersDispatch();
  const viewDispatch = useViewDispatch();
  const isRandomMode = useIsRandomMode();
  const appliedFilterCount = useAppliedFilterCount();
  const { data: preferences } = useUserPreferencesQuery({
    userId: authState.userId,
    enabled: authState.isAuthenticated && !authState.isCheckingAuth,
  });
  const paletteEnabled = preferences?.collectionCommandPaletteEnabled ?? true;
  const collectionCommandShortcut =
    preferences?.collectionCommandPaletteShortcut ??
    DEFAULT_COLLECTION_COMMAND_SHORTCUT;
  const collectionCommandAriaLabel = buildCollectionCommandOpenAriaLabel(
    collectionCommandShortcut,
  );

  const closeMenuDrawer = useCallback(() => {
    setIsOpen(false);
  }, []);

  const closeFiltersDrawer = useCallback(() => {
    setIsFiltersDrawerOpen(false);
  }, []);

  const dismissOverlayDrawers = useCallback(() => {
    closeMenuDrawer();
    closeFiltersDrawer();
  }, [closeFiltersDrawer, closeMenuDrawer]);

  useCloseMobileDrawerOnDesktop(closeMenuDrawer);
  useCloseMobileDrawerOnDesktop(closeFiltersDrawer);
  useListenBottomDrawerDismiss(dismissOverlayDrawers);

  const handleNavigation = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isDisabled) {
      e.preventDefault();
      return;
    }

    setIsOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setIsOpen(false);
  };

  const handleFiltersClick = () => {
    setIsFiltersDrawerOpen(true);
  };

  const handleCollectionCommandClick = () => {
    openCollectionCommandPalette();
  };

  const handleRandomModeToggle = () => {
    const newIsRandomMode = !isRandomMode;

    if (newIsRandomMode) {
      viewDispatch({
        type: ViewActionTypes.SetView,
        payload: "random",
      });
    }

    filtersDispatch({
      type: FiltersActionTypes.ToggleRandomMode,
      payload: undefined,
    });
  };

  const hasValidCollection =
    !(fetchingCollection || error) && Boolean(collection);
  const shouldShowFilters = showFilters && hasValidCollection;
  const shouldShowCollectionCommand = shouldShowFilters && paletteEnabled;
  const shouldShowCollectionSidePanel =
    shouldShowFilters && currentPage === "releases";

  return (
    <>
      <MobileMenuHeader
        isOpen={isOpen}
        isRandomMode={isRandomMode}
        shouldShowFilters={shouldShowFilters}
        shouldShowCollectionSidePanel={shouldShowCollectionSidePanel}
        shouldShowCollectionCommand={shouldShowCollectionCommand}
        collectionCommandAriaLabel={collectionCommandAriaLabel}
        appliedFilterCount={appliedFilterCount}
        onToggleMenu={() => setIsOpen(!isOpen)}
        onFiltersClick={handleFiltersClick}
        onRandomModeToggle={handleRandomModeToggle}
        onCollectionCommandClick={handleCollectionCommandClick}
      />

      <BottomDrawer
        isOpen={isOpen}
        onClose={closeMenuDrawer}
        chrome
        contentFlush
        title="Menu"
        titleId="mobile-menu-title"
        closeButtonAriaLabel="Close menu"
        headerClassName={styles.menuDrawerHeader}
        dataAttribute="data-mobile-menu-open"
        aboveMiniPlayer={isMiniPlayerVisible}
      >
        <div className={styles.menuBody}>
          <MobileMenuNav
            currentPage={currentPage}
            showMosaic={showMosaic}
            showReleases={showReleases}
            showDashboard={showDashboard}
            showCrates={showCrates}
            isDisabled={isDisabled}
            onNavigation={handleNavigation}
          />
          <MobileMenuDrawerFooter
            username={authState.username || null}
            onLogout={handleLogout}
            onNavigate={closeMenuDrawer}
          />
        </div>
      </BottomDrawer>

      <FiltersDrawer
        isOpen={isFiltersDrawerOpen}
        onClose={closeFiltersDrawer}
      />
    </>
  );
};
