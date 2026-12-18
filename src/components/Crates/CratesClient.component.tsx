"use client";

import type { ReactNode } from "react";
import { AppPageLoading } from "src/components/AppPageLoading/AppPageLoading.component";
import { EmptyState } from "src/components/EmptyState/EmptyState.component";
import { Page } from "src/components/Page/Page.component";
import { PageLoader } from "src/components/PageLoader/PageLoader.component";
import { CollectionPlaybackPageShell } from "src/components/PlaybackPageShell/CollectionPlaybackPageShell.component";
import { useCrate } from "src/context/crate.context";
import { useRedirectIfUnauthenticated } from "src/hooks/useRedirectIfUnauthenticated.hook";
import { CrateHubCard } from "./CrateHubCard.component";
import styles from "./CratesClient.module.css";

const CratesClient = () => {
  const { shouldRedirectHome, isCheckingAuth } = useRedirectIfUnauthenticated();
  const { crates, isLoading } = useCrate();
  if (shouldRedirectHome) {
    return null;
  }
  if (isCheckingAuth) {
    return (
      <Page>
        <AppPageLoading currentPage="crates" hideFilters />
      </Page>
    );
  }

  let cratesMainContent: ReactNode;
  if (isLoading) {
    cratesMainContent = (
      <div className={styles.loadingState}>
        <PageLoader message="Loading crates..." />
      </div>
    );
  } else if (crates.length === 0) {
    cratesMainContent = (
      <EmptyState
        variant="page"
        title="No crates yet"
        description="Create a crate from the releases page to start curating a set."
      />
    );
  } else {
    cratesMainContent = (
      <div className={styles.crateGrid}>
        {crates.map((crate) => (
          <CrateHubCard crate={crate} key={crate.id} />
        ))}
      </div>
    );
  }

  return (
    <Page>
      <CollectionPlaybackPageShell currentPage="crates" hideFilters>
        <main
          className={styles.page}
          data-testid="fmdCratesClient"
          aria-labelledby="crates-page-title"
        >
          <div className={styles.container}>
            <header className={styles.pageHeader}>
              <div className={styles.titleGroup}>
                <h1 id="crates-page-title" className={styles.title}>
                  Crates
                </h1>
                <p className={styles.subtitle}>
                  Open a crate to review releases, edit collection notes, and
                  pack for your gig.
                </p>
              </div>
              {!isLoading && crates.length > 0 ? (
                <p
                  aria-label={`${crates.length} crate${crates.length === 1 ? "" : "s"}`}
                  className={styles.headerMeta}
                  role="status"
                >
                  {crates.length} crate
                  {crates.length === 1 ? "" : "s"}
                </p>
              ) : null}
            </header>

            {cratesMainContent}
          </div>
        </main>
      </CollectionPlaybackPageShell>
    </Page>
  );
};
export default CratesClient;
