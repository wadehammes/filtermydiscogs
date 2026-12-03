"use client";

import { ReleaseModalLazyOverlay } from "src/components/ReleaseModal/ReleaseModalLazyOverlay.component";
import { useRegisterCollectionReleaseModalClick } from "src/context/collectionReleaseModalClick.context";
import { useRegisterPlaybackReleaseClick } from "src/context/playbackReleaseClick.context";
import { useSelectedReleaseModal } from "src/hooks/useSelectedReleaseModal.hook";
import type { DiscogsRelease } from "src/types";

interface CollectionReleaseModalLayerProps {
  collectionUsername: string | null;
  fallbackReleases: DiscogsRelease[];
}

export const CollectionReleaseModalLayer = ({
  collectionUsername,
  fallbackReleases,
}: CollectionReleaseModalLayerProps) => {
  const { selectedRelease, handleReleaseClick, handleCloseModal } =
    useSelectedReleaseModal({
      collectionUsername,
      fallbackReleases,
    });

  useRegisterCollectionReleaseModalClick(handleReleaseClick);
  useRegisterPlaybackReleaseClick(handleReleaseClick);

  return (
    <ReleaseModalLazyOverlay
      release={selectedRelease}
      onClose={handleCloseModal}
      onReleaseClick={handleReleaseClick}
    />
  );
};
