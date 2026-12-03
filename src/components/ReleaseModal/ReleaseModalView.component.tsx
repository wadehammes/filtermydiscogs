"use client";

import classNames from "classnames";
import styles from "src/components/ReleaseModal/ReleaseModal.module.css";
import { ReleaseModalBody } from "src/components/ReleaseModalBody/ReleaseModalBody.component";
import { ReleaseSimilarSidebar } from "src/components/ReleaseSimilarSidebar/ReleaseSimilarSidebar.component";
import { ReleaseSummaryHero } from "src/components/ReleaseSummaryHero/ReleaseSummaryHero.component";
import { ReleaseSummaryHeroToolbar } from "src/components/ReleaseSummaryHeroToolbar/ReleaseSummaryHeroToolbar.component";
import { ScrollModal } from "src/components/ScrollModal/ScrollModal.component";
import { definedProps } from "src/utils/definedProps";
import type { ReleaseModalShellProps } from "./ReleaseModalView.types";

export const ReleaseModalView = ({
  isOpen,
  release,
  onClose,
  onReleaseClick,
  aboveBottomDrawer = false,
  aboveCollectionCommandPalette = false,
  showSimilarSection,
  showAsideSimilar,
  showInlineSimilar,
  isSimilarLoading,
  similarShellProps,
}: ReleaseModalShellProps) => (
  <ScrollModal
    ariaLabelledBy="release-modal-title"
    isOpen={isOpen}
    onClose={onClose}
    testId="fmdReleaseModal"
    escapeStackingContext
    aboveBottomDrawer={aboveBottomDrawer}
    aboveCollectionCommandPalette={aboveCollectionCommandPalette}
    panelClassName={classNames({
      [styles.modalWide]: showSimilarSection,
    })}
    contentClassName={classNames(styles.modalScrollContent, {
      [styles.modalMain]: showAsideSimilar,
    })}
    aside={
      showAsideSimilar ? (
        <ReleaseSimilarSidebar
          variant="aside"
          isLoading={isSimilarLoading}
          {...similarShellProps}
        />
      ) : undefined
    }
    toolbar={
      showAsideSimilar ? (
        <ReleaseSummaryHeroToolbar release={release} onClose={onClose} />
      ) : undefined
    }
    header={
      <div className={classNames(styles.heroSection)}>
        <ReleaseSummaryHero
          release={release}
          titleId="release-modal-title"
          showToolbar={!showAsideSimilar}
          {...definedProps({
            onClose: showAsideSimilar ? undefined : onClose,
          })}
        />
      </div>
    }
  >
    <ReleaseModalBody
      release={release}
      isOpen={isOpen}
      {...definedProps(
        showInlineSimilar
          ? {
              ...similarShellProps,
              isSimilarLoading,
            }
          : {
              onReleaseClick,
            },
      )}
    />
  </ScrollModal>
);
