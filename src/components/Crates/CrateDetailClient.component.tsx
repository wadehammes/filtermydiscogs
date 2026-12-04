"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { CrateDrawerProvider } from "src/components/CrateDrawer/CrateDrawer.context";
import { useCrateDrawerContext } from "src/components/CrateDrawer/useCrateDrawerContext.hook";
import { CrateDrawerDialogs } from "src/components/CrateDrawerDialogs/CrateDrawerDialogs.component";
import { CrateReleaseListToolbar } from "src/components/CrateReleaseListToolbar/CrateReleaseListToolbar.component";
import { CrateSetNotesScratchpad } from "src/components/CrateSetNotesScratchpad/CrateSetNotesScratchpad.component";
import { EmptyState } from "src/components/EmptyState/EmptyState.component";
import { PageLoader } from "src/components/PageLoader/PageLoader.component";
import { CollectionPlaybackPageShell } from "src/components/PlaybackPageShell/CollectionPlaybackPageShell.component";
import { ReleaseModalLazyOverlay } from "src/components/ReleaseModal/ReleaseModalLazyOverlay.component";
import { CRATE_DETAIL_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { useCrate } from "src/context/crate.context";
import { useRegisterPlaybackReleaseClick } from "src/context/playbackReleaseClick.context";
import { useRedirectIfUnauthenticated } from "src/hooks/useRedirectIfUnauthenticated.hook";
import { useSelectedReleaseModal } from "src/hooks/useSelectedReleaseModal.hook";
import { countVisibleCrateReleases } from "src/lib/crate-layout";
import { CrateDetailActionsMenu } from "./CrateDetailActionsMenu.component";
import styles from "./CrateDetailClient.module.css";
import { CrateDetailHeader } from "./CrateDetailHeader.component";
import { CrateLayoutList } from "./CrateLayoutList.component";

interface CrateDetailClientProps {
  crateId: string;
}

interface CrateDetailWorkspaceProps {
  onReleaseClick: (instanceId: string) => void;
}

const CrateDetailWorkspace = ({
  onReleaseClick,
}: CrateDetailWorkspaceProps) => {
  const {
    activeCrateId,
    hidePackedItems,
    isPacked,
    layoutItems,
    packedEnabled,
    removeFromCrate,
    selectedReleases,
    setPacked,
  } = useCrateDrawerContext();

  const [topInsertMount, setTopInsertMount] = useState<HTMLElement | null>(
    null,
  );
  const [bottomInsertMount, setBottomInsertMount] =
    useState<HTMLElement | null>(null);

  const visibleReleaseCount = useMemo(
    () =>
      countVisibleCrateReleases({
        items: layoutItems,
        hidePackedItems,
        isPacked,
        packedEnabled,
      }),
    [hidePackedItems, isPacked, layoutItems, packedEnabled],
  );

  const showAllPackedState =
    packedEnabled && visibleReleaseCount === 0 && selectedReleases.length > 0;

  let releasesContent: ReactNode = null;
  if (showAllPackedState) {
    releasesContent = (
      <EmptyState
        variant="panel"
        title="All albums packed for your gig."
        className={styles.emptyState}
      />
    );
  } else if (activeCrateId) {
    releasesContent = (
      <CrateLayoutList
        crateId={activeCrateId}
        layoutItems={layoutItems}
        hidePackedItems={hidePackedItems}
        packedEnabled={packedEnabled}
        isPacked={isPacked}
        setPacked={setPacked}
        removeFromCrate={removeFromCrate}
        onReleaseClick={onReleaseClick}
        topInsertMount={topInsertMount}
        bottomInsertMount={bottomInsertMount}
      />
    );
  }

  return (
    <div className={styles.detailMain}>
      <div className={styles.mastheadRow}>
        <CrateDetailHeader />
      </div>
      {activeCrateId ? (
        <CrateDetailActionsMenu className={styles.crateDetailActionsMenu} />
      ) : null}

      <div className={styles.workspace}>
        <div className={styles.releasesColumn}>
          <div className={styles.releasesPanel}>
            <div className={styles.releasesPanelToolbarWrap}>
              <CrateReleaseListToolbar
                className={styles.releasesPanelToolbar}
              />
              <div
                ref={setTopInsertMount}
                className={styles.releasesPanelEdgeInsertMount}
                data-testid="fmdCrateLayoutTopInsertMount"
              />
            </div>
            <div className={styles.releasesPanelBody}>{releasesContent}</div>
            <div
              ref={setBottomInsertMount}
              className={styles.releasesPanelEdgeInsertMount}
              data-testid="fmdCrateLayoutBottomInsertMount"
            />
          </div>
        </div>

        <aside className={styles.notesColumn}>
          <div className={styles.notesPanel}>
            <CrateSetNotesScratchpad variant="panel" />
          </div>
        </aside>
      </div>

      <CrateDrawerDialogs />
    </div>
  );
};

const CrateDetailClientContent = ({ crateId }: CrateDetailClientProps) => {
  const { shouldRedirectHome, isCheckingAuth } = useRedirectIfUnauthenticated();
  const { crates, isLoading, selectCrate, selectedReleases } = useCrate();
  const { selectedRelease, handleReleaseClick, handleCloseModal } =
    useSelectedReleaseModal({ fallbackReleases: selectedReleases });

  useRegisterPlaybackReleaseClick(handleReleaseClick);

  useEffect(() => {
    if (crateId) {
      selectCrate(crateId);
    }
  }, [crateId, selectCrate]);

  const crateExists = crates.some((crate) => crate.id === crateId);

  if (shouldRedirectHome || isCheckingAuth) {
    return null;
  }

  let crateDetailBody: ReactNode;
  if (isLoading) {
    crateDetailBody = (
      <div className={styles.loadingState}>
        <PageLoader message="Loading crate..." />
      </div>
    );
  } else if (!crateExists) {
    crateDetailBody = (
      <EmptyState
        variant="panel"
        title="Crate not found."
        className={styles.emptyState}
      >
        <Link href="/crates" className={styles.backLink}>
          ← Back to crates
        </Link>
      </EmptyState>
    );
  } else {
    crateDetailBody = (
      <CrateDrawerProvider onReleaseClick={handleReleaseClick}>
        <CrateDetailWorkspace onReleaseClick={handleReleaseClick} />
      </CrateDrawerProvider>
    );
  }

  return (
    <CollectionPlaybackPageShell
      currentPage="crates"
      hideFilters
      overlays={
        <ReleaseModalLazyOverlay
          release={selectedRelease}
          onClose={handleCloseModal}
          onReleaseClick={handleReleaseClick}
        />
      }
    >
      <main
        className={styles.page}
        data-testid="fmdCrateDetailClient"
        aria-label={CRATE_DETAIL_MAIN_LABEL}
      >
        <div className={styles.container}>{crateDetailBody}</div>
      </main>
    </CollectionPlaybackPageShell>
  );
};

const CrateDetailClient = ({ crateId }: CrateDetailClientProps) => {
  return <CrateDetailClientContent crateId={crateId} />;
};

export default CrateDetailClient;
