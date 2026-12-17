"use client";

import Link from "next/link";
import { useMemo } from "react";
import { PageLoader } from "src/components/PageLoader/PageLoader.component";
import { PlaybackScrollSpacer } from "src/components/PlaybackScrollSpacer/PlaybackScrollSpacer.component";
import { PublicReleaseModal } from "src/components/PublicReleaseModal/PublicReleaseModal.component";
import { PublicShareMarketingSection } from "src/components/PublicShareMarketingSection/PublicShareMarketingSection.component";
import { PublicSharePlaybackShell } from "src/components/PublicSharePlaybackShell/PublicSharePlaybackShell.component";
import { ReleaseCardGrid } from "src/components/ReleaseCardGrid/ReleaseCardGrid.component";
import { PUBLIC_SHARED_CRATE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import { useRegisterPlaybackReleaseClick } from "src/context/playbackReleaseClick.context";
import { usePublicCrateQuery } from "src/hooks/queries/usePublicCrateQuery";
import { usePublicSelectedReleaseModal } from "src/hooks/useSelectedReleaseModal.hook";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import type { DiscogsRelease } from "src/types";
import type { CrateWithReleasesResponse } from "src/types/crate.types";
import type { PublicCrateSeoSummary } from "src/utils/buildPublicCrateFacetSummary";
import { formatDate } from "src/utils/dateHelpers";
import styles from "./PublicCrate.module.css";
import { PublicCrateFacetPanel } from "./PublicCrateFacetPanel.component";

interface PublicCrateClientProps {
  crateId: string;
  initialPublicCrate?: CrateWithReleasesResponse;
  seoSummary?: PublicCrateSeoSummary;
}

const PublicCrateLoadedContent = ({
  crate,
  releases,
  pagination,
  seoSummary,
}: {
  crate: NonNullable<
    ReturnType<typeof usePublicCrateQuery>["data"]
  >["crate"] & {
    username?: string | null;
  };
  releases: DiscogsRelease[];
  pagination: NonNullable<
    ReturnType<typeof usePublicCrateQuery>["data"]
  >["pagination"];
  seoSummary?: PublicCrateSeoSummary;
}) => {
  const { selectedRelease, handleReleaseClick, handleCloseModal } =
    usePublicSelectedReleaseModal({ fallbackReleases: releases });

  useRegisterPlaybackReleaseClick(handleReleaseClick);

  if (!pagination) {
    throw new Error("Pagination data is missing");
  }

  return (
    <>
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.publicShareStack}>
            <div className={styles.crateBody}>
              <header>
                <h1 className={styles.title}>{crate.name}</h1>
                <div className={styles.meta}>
                  {crate.username ? (
                    <>
                      By {crate.username}
                      {" · "}
                    </>
                  ) : null}
                  {pagination.total} release{pagination.total !== 1 ? "s" : ""}
                  <div className={styles.metaContainer}>
                    {crate.created_at ? (
                      <span>
                        Created {formatDate(String(crate.created_at))}
                      </span>
                    ) : null}
                    {crate.updated_at &&
                      new Date(crate.updated_at).getTime() !==
                        new Date(crate.created_at).getTime() && (
                        <time dateTime={String(crate.updated_at)}>
                          Updated {formatDate(String(crate.updated_at))}
                        </time>
                      )}
                  </div>
                </div>
              </header>

              {releases.length > 0 ? (
                <>
                  <h2 className={accessibilityStyles.visuallyHidden}>
                    Releases in crate
                  </h2>
                  <ReleaseCardGrid
                    releases={releases}
                    onReleaseClick={handleReleaseClick}
                  />
                  {seoSummary ? (
                    <PublicCrateFacetPanel
                      intro={seoSummary.intro}
                      facetKeywords={seoSummary.facetKeywords}
                    />
                  ) : null}
                </>
              ) : (
                <p className={styles.text}>This crate is empty.</p>
              )}
            </div>

            <PublicShareMarketingSection />
          </div>
          <PlaybackScrollSpacer />
        </div>
      </div>
      <PublicReleaseModal
        isOpen={selectedRelease !== null}
        release={selectedRelease}
        onClose={handleCloseModal}
      />
    </>
  );
};

const PublicCrateClientContent = ({
  crateId,
  initialPublicCrate,
  seoSummary,
}: PublicCrateClientProps) => {
  const { data, isPending, isError, error } = usePublicCrateQuery({
    crateId,
    ...(initialPublicCrate !== undefined ? { initialPublicCrate } : {}),
  });

  const releases = useMemo(
    () => data?.releases.map((item) => item.release) ?? [],
    [data?.releases],
  );

  if (isPending && !data && initialPublicCrate === undefined) {
    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <PageLoader message="Loading crate..." />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    const errorMessage =
      error instanceof Error ? error.message : "Failed to load crate";

    return (
      <div className={styles.container}>
        <div className={styles.content}>
          <div className={styles.section}>
            <h2 className={styles.heading}>Crate Not Found</h2>
            <p className={styles.text}>
              {errorMessage.includes("private")
                ? "This crate is private and cannot be viewed."
                : "This crate doesn't exist or has been removed."}
            </p>
            <p className={styles.text}>
              <Link href="/" className={styles.inlineLink}>
                Return to home
              </Link>
            </p>
          </div>
          <PublicShareMarketingSection />
        </div>
      </div>
    );
  }

  const { crate, pagination } = data;
  const crateWithUsername = crate as typeof crate & {
    username?: string | null;
  };

  return (
    <PublicCrateLoadedContent
      crate={crateWithUsername}
      releases={releases}
      pagination={pagination}
      {...(seoSummary ? { seoSummary } : {})}
    />
  );
};

export const PublicCrateClient = ({
  crateId,
  initialPublicCrate,
  seoSummary,
}: PublicCrateClientProps) => {
  return (
    <main
      data-testid="fmdPublicCrate"
      aria-label={PUBLIC_SHARED_CRATE_MAIN_LABEL}
    >
      <PublicSharePlaybackShell>
        <PublicCrateClientContent
          crateId={crateId}
          {...(initialPublicCrate !== undefined ? { initialPublicCrate } : {})}
          {...(seoSummary ? { seoSummary } : {})}
        />
      </PublicSharePlaybackShell>
    </main>
  );
};
