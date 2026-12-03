"use client";

import classNames from "classnames";
import styles from "src/components/ReleaseModal/ReleaseModal.module.css";
import { ReleaseModalPlaybackLoadError } from "src/components/ReleaseModal/ReleaseModalPlaybackLoadError.component";
import { ReleaseModalPlaybackTracksFromState } from "src/components/ReleaseModal/ReleaseModalPlaybackTracksFromState.component";
import { useReleaseModalPlayback } from "src/components/ReleaseModal/useReleaseModalPlayback.hook";
import { ReleaseNotes } from "src/components/ReleaseNotes/ReleaseNotes.component";
import {
  ReleaseNotesEditorProvider,
  useReleaseNotesEditorContext,
} from "src/components/ReleaseNotes/ReleaseNotesEditor.context";
import { ReleaseNotesModalSkeleton } from "src/components/ReleaseNotes/ReleaseNotesModalSkeleton.component";
import { ReleaseSimilarSidebar } from "src/components/ReleaseSimilarSidebar/ReleaseSimilarSidebar.component";
import { ReleaseTracklistSkeleton } from "src/components/ReleaseTracklist/ReleaseTracklistSkeleton.component";
import type { DiscogsRelease } from "src/types";
import { definedProps } from "src/utils/definedProps";

const ReleaseModalNotesSection = ({ release }: { release: DiscogsRelease }) => {
  const { isFieldsLoading } = useReleaseNotesEditorContext();

  if (isFieldsLoading) {
    return <ReleaseNotesModalSkeleton />;
  }

  return <ReleaseNotes release={release} variant="modal" />;
};

interface ReleaseModalBodyProps {
  release: DiscogsRelease;
  isOpen: boolean;
  similarReleases?: DiscogsRelease[];
  totalSimilarMatchCount?: number;
  isSimilarLoading?: boolean;
  similarPageCount?: number;
  similarPageIndex?: number;
  canGoSimilarPagePrev?: boolean;
  canGoSimilarPageNext?: boolean;
  onSimilarPagePrev?: () => void;
  onSimilarPageNext?: () => void;
  onReleaseClick?: (instanceId: string) => void;
}

export const ReleaseModalBody = ({
  release,
  isOpen,
  similarReleases,
  totalSimilarMatchCount,
  isSimilarLoading,
  similarPageCount,
  similarPageIndex,
  canGoSimilarPagePrev,
  canGoSimilarPageNext,
  onSimilarPagePrev,
  onSimilarPageNext,
  onReleaseClick,
}: ReleaseModalBodyProps) => {
  const playback = useReleaseModalPlayback({ release, isOpen });
  const { isLoading, isError, releaseDetailError, refetch } = playback;
  return (
    <ReleaseNotesEditorProvider
      key={String(release.instance_id)}
      release={release}
    >
      <div className={styles.body} data-testid="fmdReleaseModalBody">
        {isError ? (
          <ReleaseModalPlaybackLoadError
            error={releaseDetailError}
            onRetry={() => refetch()}
          />
        ) : null}

        <div className={styles.bodyCards}>
          {isLoading ? (
            <section
              className={classNames(styles.modalCard, styles.playbackSection)}
              aria-label="Tracks"
            >
              <ReleaseTracklistSkeleton />
            </section>
          ) : null}

          <ReleaseModalPlaybackTracksFromState
            release={release}
            playback={playback}
          />

          <section
            className={classNames(styles.modalCard, styles.notesSection)}
            aria-label="Release notes"
          >
            <ReleaseModalNotesSection release={release} />
          </section>
        </div>

        {similarReleases !== undefined ? (
          <ReleaseSimilarSidebar
            variant="inline"
            similarReleases={similarReleases}
            isLoading={isSimilarLoading ?? false}
            {...definedProps({
              totalSimilarMatchCount,
              similarPageCount,
              similarPageIndex,
              canGoSimilarPagePrev,
              canGoSimilarPageNext,
              onReleaseClick,
              onSimilarPagePrev,
              onSimilarPageNext,
            })}
          />
        ) : null}
      </div>
    </ReleaseNotesEditorProvider>
  );
};
