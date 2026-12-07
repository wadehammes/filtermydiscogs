"use client";

import { DESKTOP_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import { usePaintDeferredMount } from "src/hooks/usePaintDeferredMount.hook";
import { definedProps } from "src/utils/definedProps";
import { releaseHasSimilarMatchTags } from "src/utils/similarReleases";
import type { ReleaseModalProps } from "./ReleaseModal.types";
import { ReleaseModalView } from "./ReleaseModalView.component";
import { RELEASE_MODAL_SIMILAR_SHELL_IDLE } from "./releaseModalSimilarShell.constants";
import { useSimilarReleasesInCollection } from "./useSimilarReleasesInCollection.hook";

export const ReleaseModalContent = ({
  isOpen,
  release,
  onClose,
  onReleaseClick,
  aboveBottomDrawer = false,
  aboveCollectionCommandPalette = false,
}: ReleaseModalProps) => {
  const releaseCanHaveSimilar =
    release !== null && releaseHasSimilarMatchTags(release);
  const similarScoringReady = usePaintDeferredMount(isOpen);
  const similarScoringEnabled =
    isOpen && releaseCanHaveSimilar && similarScoringReady;
  const isDesktop = useMediaQuery(DESKTOP_LAYOUT_MEDIA_QUERY);

  const similar = useSimilarReleasesInCollection(
    release,
    similarScoringEnabled,
  );

  const isSimilarLoading = !similarScoringReady || similar.isSimilarLoading;
  const showAsideSimilar = releaseCanHaveSimilar && isDesktop;
  const showInlineSimilar = releaseCanHaveSimilar && !isDesktop;

  const similarShellProps = similarScoringReady
    ? {
        similarReleases: similar.similarReleases,
        totalSimilarMatchCount: similar.totalSimilarMatchCount,
        similarPageCount: similar.similarPageCount,
        similarPageIndex: similar.similarPageIndex,
        canGoSimilarPagePrev: similar.canGoSimilarPagePrev,
        canGoSimilarPageNext: similar.canGoSimilarPageNext,
        showSimilarEmpty: similar.showSimilarEmpty,
        ...definedProps({
          onReleaseClick,
          onSimilarPagePrev: similar.goSimilarPagePrev,
          onSimilarPageNext: similar.goSimilarPageNext,
        }),
      }
    : RELEASE_MODAL_SIMILAR_SHELL_IDLE;

  if (!(isOpen && release)) {
    return null;
  }

  return (
    <ReleaseModalView
      isOpen={isOpen}
      release={release}
      onClose={onClose}
      aboveBottomDrawer={aboveBottomDrawer}
      aboveCollectionCommandPalette={aboveCollectionCommandPalette}
      showSimilarSection={releaseCanHaveSimilar}
      showAsideSimilar={showAsideSimilar}
      showInlineSimilar={showInlineSimilar}
      isSimilarLoading={isSimilarLoading}
      similarShellProps={similarShellProps}
      {...definedProps({ onReleaseClick })}
    />
  );
};
