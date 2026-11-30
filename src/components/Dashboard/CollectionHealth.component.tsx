"use client";

import { useMemo, useState } from "react";
import { useAuth } from "src/context/auth.context";
import type { CollectionHealth as CollectionHealthType } from "src/types/dashboard.types";
import type { DashboardDrilldownTarget } from "src/utils/dashboardDrilldownFilters";
import { definedProps } from "src/utils/definedProps";
import styles from "./CollectionHealth.module.css";
import { DuplicatesDetailModal } from "./DuplicatesDetailModal.component";

type DuplicateDetailModal = "duplicates" | "potential";

interface CollectionHealthComponentProps {
  health: CollectionHealthType;
  hideHeading?: boolean;
  onDrilldown?: (target: DashboardDrilldownTarget) => void;
  onReleaseClick?: (instanceId: string) => void;
}

export const CollectionHealth = ({
  health,
  hideHeading = false,
  onDrilldown,
  onReleaseClick,
}: CollectionHealthComponentProps) => {
  const [detailModal, setDetailModal] = useState<DuplicateDetailModal | null>(
    null,
  );
  const { state: authState } = useAuth();
  const { username } = authState;

  const collectionUrl = username
    ? `https://www.discogs.com/user/${username}/collection`
    : null;

  const exactDuplicateGroups = useMemo(
    () => health.duplicateGroups.filter((group) => group.type === "master_id"),
    [health.duplicateGroups],
  );

  const potentialDuplicateGroups = useMemo(
    () =>
      health.duplicateGroups.filter((group) => group.type === "title_artist"),
    [health.duplicateGroups],
  );

  let activeModal: {
    title: string;
    description: string;
    duplicateGroups: typeof exactDuplicateGroups;
  } | null = null;
  if (detailModal === "duplicates") {
    activeModal = {
      title: "Exact duplicates",
      description: "Releases with the same master ID",
      duplicateGroups: exactDuplicateGroups,
    };
  } else if (detailModal === "potential") {
    activeModal = {
      title: "Potential duplicates",
      description: "Releases with the same title and artist",
      duplicateGroups: potentialDuplicateGroups,
    };
  }

  return (
    <div className={styles.healthContainer}>
      {!hideHeading && <h2>Collection Health</h2>}

      <div className={styles.healthGrid}>
        <fieldset className={styles.healthCard} aria-label="Exact Duplicates">
          <div className={styles.healthLabel}>Exact Duplicates</div>
          <div className={styles.healthValue}>{health.duplicateCount}</div>
          <div className={styles.healthDescription}>
            Releases with the same master ID
          </div>
          {health.duplicateCount > 0 && (
            <button
              type="button"
              className={styles.expandButton}
              onClick={() => setDetailModal("duplicates")}
            >
              Show details
            </button>
          )}
        </fieldset>

        <fieldset
          className={styles.healthCard}
          aria-label="Potential Duplicates"
        >
          <div className={styles.healthLabel}>Potential Duplicates</div>
          <div className={styles.healthValue}>{health.potentialDuplicates}</div>
          <div className={styles.healthDescription}>
            Releases with same title and artist
          </div>
          {health.potentialDuplicates > 0 && (
            <button
              type="button"
              className={styles.expandButton}
              onClick={() => setDetailModal("potential")}
            >
              Show details
            </button>
          )}
        </fieldset>

        <fieldset className={styles.healthCard} aria-label="Unrated Releases">
          <div className={styles.healthLabel}>Unrated Releases</div>
          <div className={styles.healthValue}>
            {health.releasesWithoutRating}
          </div>
          <div className={styles.healthDescription}>
            Releases without a rating
          </div>
          {health.releasesWithoutRating > 0 && collectionUrl && (
            <a
              href={collectionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.rateLink}
            >
              Go rate your releases
            </a>
          )}
        </fieldset>
      </div>

      <DuplicatesDetailModal
        isOpen={activeModal !== null}
        title={activeModal?.title ?? ""}
        description={activeModal?.description ?? ""}
        duplicateGroups={activeModal?.duplicateGroups ?? []}
        onClose={() => setDetailModal(null)}
        {...definedProps({ onDrilldown, onReleaseClick })}
      />
    </div>
  );
};
