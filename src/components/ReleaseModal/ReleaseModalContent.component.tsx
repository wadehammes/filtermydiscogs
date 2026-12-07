"use client";

import { useMemo } from "react";
import { DESKTOP_LAYOUT_MEDIA_QUERY } from "src/constants/layoutMediaQueries";
import { useMediaQuery } from "src/hooks/useMediaQuery.hook";
import { usePaintDeferredMount } from "src/hooks/usePaintDeferredMount.hook";
import { definedProps } from "src/utils/definedProps";
import { releaseHasSimilarMatchTags } from "src/utils/similarReleases";
import type { ReleaseModalProps } from "./ReleaseModal.types";
import { ReleaseModalView } from "./ReleaseModalView.component";
import { RELEASE_MODAL_SIMILAR_SHELL_IDLE } from "./releaseModalSimilarShell.constants";
import { useReleaseModalSimilarSection } from "./useReleaseModalSimilarSection.hook";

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
  const similarDataReady = usePaintDeferredMount(isOpen);
  const isDesktop = useMediaQuery(DESKTOP_LAYOUT_MEDIA_QUERY);
  const similarSectionEnabled =
    isOpen && similarDataReady && releaseCanHaveSimilar;

  const {
    showSimilarSection: showSimilarSectionFromData,
    showAsideSimilar: showAsideSimilarFromData,
    showInlineSimilar: showInlineSimilarFromData,
    isSimilarLoading: isSimilarLoadingFromData,
    similarSidebarShellProps,
  } = useReleaseModalSimilarSection(
    release,
    similarSectionEnabled,
    onReleaseClick,
  );

  const {
    showSimilarSection,
    showAsideSimilar,
    showInlineSimilar,
    isSimilarLoading,
    similarShellProps,
  } = useMemo(() => {
    if (!releaseCanHaveSimilar) {
      return {
        showSimilarSection: false,
        showAsideSimilar: false,
        showInlineSimilar: false,
        isSimilarLoading: false,
        similarShellProps: RELEASE_MODAL_SIMILAR_SHELL_IDLE,
      };
    }

    const showSimilarSectionForShell =
      !similarDataReady ||
      isSimilarLoadingFromData ||
      showSimilarSectionFromData;
    const similarShellPropsForView = similarDataReady
      ? similarSidebarShellProps
      : RELEASE_MODAL_SIMILAR_SHELL_IDLE;

    return {
      showSimilarSection: showSimilarSectionForShell,
      showAsideSimilar: showSimilarSectionForShell && isDesktop,
      showInlineSimilar: showSimilarSectionForShell && !isDesktop,
      isSimilarLoading: !similarDataReady || isSimilarLoadingFromData,
      similarShellProps: similarShellPropsForView,
    };
  }, [
    isDesktop,
    isSimilarLoadingFromData,
    releaseCanHaveSimilar,
    showSimilarSectionFromData,
    similarDataReady,
    similarSidebarShellProps,
  ]);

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
      showSimilarSection={showSimilarSection}
      showAsideSimilar={showAsideSimilar}
      showInlineSimilar={showInlineSimilar}
      isSimilarLoading={isSimilarLoading}
      similarShellProps={similarShellProps}
      {...definedProps({ onReleaseClick })}
    />
  );
};
