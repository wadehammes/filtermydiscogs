"use client";

import classNames from "classnames";
import type { ReactNode } from "react";
import { BottomDrawer } from "src/components/BottomDrawer/BottomDrawer.component";
import { CrateDrawerProvider } from "src/components/CrateDrawer/CrateDrawer.context";
import { useCrateDrawerContext } from "src/components/CrateDrawer/useCrateDrawerContext.hook";
import { CrateDrawerDialogs } from "src/components/CrateDrawerDialogs/CrateDrawerDialogs.component";
import { CrateDrawerFooter } from "src/components/CrateDrawerFooter/CrateDrawerFooter.component";
import { CrateDrawerReleases } from "src/components/CrateDrawerReleases/CrateDrawerReleases.component";
import { CrateSelector } from "src/components/CrateSelector/CrateSelector.component";
import { DrawerLoadRetry } from "src/components/DrawerLoadRetry/DrawerLoadRetry.component";
import { OverlayStack } from "src/components/OverlayStack/OverlayStack.component";
import { BELOW_DESKTOP_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import { useCrate } from "src/context/crate.context";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import { definedProps } from "src/utils/definedProps";
import styles from "./CrateDrawer.module.css";

interface CrateDrawerProps {
  isOpen: boolean;
  onReleaseClick?: (instanceId: string) => void;
  aboveMiniPlayer?: boolean;
}

interface CrateDrawerMobileProps {
  isOpen: boolean;
  aboveMiniPlayer: boolean;
  crateSelector: ReactNode;
  drawerContent: ReactNode;
  onClose: () => void;
}

const useShowPackingToolbar = () => {
  const { packedEnabled } = useCrateDrawerContext();
  return packedEnabled;
};

const CrateDrawerMobile = ({
  isOpen,
  aboveMiniPlayer,
  crateSelector,
  drawerContent,
  onClose,
}: CrateDrawerMobileProps) => {
  const showPackingToolbar = useShowPackingToolbar();

  return (
    <BottomDrawer
      isOpen={isOpen}
      onClose={onClose}
      chrome
      closeButtonPlacement="floating"
      closeButtonAriaLabel="Close crate drawer"
      contentFlush={showPackingToolbar}
      dataAttribute="data-collection-side-panel-open"
      headerContent={crateSelector}
      footer={<CrateDrawerFooter />}
      aboveMiniPlayer={aboveMiniPlayer}
    >
      <div
        className={classNames(styles.mobileContent, {
          [styles.mobileContentInset]: showPackingToolbar,
        })}
      >
        {drawerContent}
      </div>
    </BottomDrawer>
  );
};

interface CrateDrawerDesktopProps {
  crateSelector: ReactNode;
  drawerContent: ReactNode;
}

const CrateDrawerDesktop = ({
  crateSelector,
  drawerContent,
}: CrateDrawerDesktopProps) => {
  const showPackingToolbar = useShowPackingToolbar();

  return (
    <div className={styles.drawer} data-crate-drawer-desktop>
      <OverlayStack
        className={styles.overlayStack}
        escapeStackingContext
        popoverZIndex="calc(var(--z-9-playback-dock) + 1)"
      >
        <div className={styles.header}>{crateSelector}</div>
        <div
          className={classNames(styles.content, {
            [styles.contentFlushTop]: showPackingToolbar,
          })}
        >
          {drawerContent}
        </div>
      </OverlayStack>
      <CrateDrawerFooter />
    </div>
  );
};

export const CrateDrawer = ({
  isOpen,
  onReleaseClick,
  aboveMiniPlayer = false,
}: CrateDrawerProps) => {
  const {
    toggleDrawer,
    isCratesLoadError,
    isRetryingCratesLoad,
    retryCratesLoad,
  } = useCrate();
  const isMobile = useMediaQuery(BELOW_DESKTOP_LAYOUT_MEDIA_QUERY);
  const drawerContent = isCratesLoadError ? (
    <DrawerLoadRetry
      title="Couldn't load your crates"
      onRetry={retryCratesLoad}
      isRetrying={isRetryingCratesLoad}
      testId="fmdCrateDrawerLoadRetry"
    />
  ) : (
    <CrateDrawerReleases />
  );

  const crateSelector = (
    <CrateSelector className={classNames(styles.headerCrateSelector)} />
  );

  return (
    <CrateDrawerProvider {...definedProps({ onReleaseClick })}>
      {isMobile ? (
        <CrateDrawerMobile
          isOpen={isOpen}
          aboveMiniPlayer={aboveMiniPlayer}
          crateSelector={crateSelector}
          drawerContent={drawerContent}
          onClose={toggleDrawer}
        />
      ) : (
        <CrateDrawerDesktop
          crateSelector={crateSelector}
          drawerContent={drawerContent}
        />
      )}

      <CrateDrawerDialogs />
    </CrateDrawerProvider>
  );
};
