"use client";

import styles from "src/components/ReleaseModal/ReleaseModal.module.css";
import { ReleaseModalPlaybackLoadError } from "src/components/ReleaseModal/ReleaseModalPlaybackLoadError.component";
import { ReleaseModalPlaybackTracksFromState } from "src/components/ReleaseModal/ReleaseModalPlaybackTracksFromState.component";
import { usePublicReleaseModalReleaseDetailQuery } from "src/components/ReleaseModal/usePublicReleaseModalReleaseDetailQuery.hook";
import { useReleaseModalPlayback } from "src/components/ReleaseModal/useReleaseModalPlayback.hook";
import { Spinner } from "src/components/Spinner/Spinner.component";
import type { DiscogsRelease } from "src/types";
import { parseReleaseId } from "src/utils/releaseNotes";

interface PublicReleaseModalBodyProps {
  release: DiscogsRelease;
  isOpen: boolean;
}

export const PublicReleaseModalBody = ({
  release,
  isOpen,
}: PublicReleaseModalBodyProps) => {
  const releaseId = parseReleaseId(release);
  const releaseIdString = releaseId !== null ? String(releaseId) : "";
  const queryEnabled = isOpen && releaseId !== null;
  const releaseDetailQuery = usePublicReleaseModalReleaseDetailQuery({
    releaseIdString,
    enabled: queryEnabled,
  });
  const playback = useReleaseModalPlayback({
    release,
    isOpen,
    releaseDetailQuery,
  });
  const { isLoading, isError, releaseDetailError, refetch } = playback;

  return (
    <div className={styles.body} data-testid="fmdPublicReleaseModalBody">
      {isLoading ? (
        <div className={styles.loadingState}>
          <Spinner size="md" aria-label="Loading release details" />
          <p className={styles.loadingMessage}>Loading tracklist…</p>
        </div>
      ) : null}

      {isError ? (
        <ReleaseModalPlaybackLoadError
          error={releaseDetailError}
          onRetry={() => refetch()}
        />
      ) : null}

      <ReleaseModalPlaybackTracksFromState
        release={release}
        playback={playback}
      />
    </div>
  );
};
