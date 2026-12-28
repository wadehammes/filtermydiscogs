"use client";

import classNames from "classnames";
import tableRowActionStyles from "src/styles/modules/table-row-actions.module.css";
import stackStyles from "src/styles/modules/vertical-action-stack.module.css";
import segmentedStyles from "src/ui/SegmentedControl/segmented-control.module.css";
import styles from "./ReleaseCard.module.css";

type ReleaseCardOverlayLayout = "horizontal" | "vertical" | "table";
type ReleaseCardNotesVariant = "card" | "mobile" | "table";

interface UseReleaseCardOverlayLayoutParams {
  layout: ReleaseCardOverlayLayout;
  notesVariant: ReleaseCardNotesVariant;
}

export const useReleaseCardOverlayLayout = ({
  layout,
  notesVariant,
}: UseReleaseCardOverlayLayoutParams) => {
  const isTable = layout === "table";
  const isVertical = layout === "vertical";
  const useMobileTapPadding = isVertical && notesVariant === "mobile";

  const slotClass = classNames({
    [stackStyles.overlayActionSlot]: isVertical,
    [stackStyles.overlayActionSlotMobile]: isVertical && useMobileTapPadding,
    [styles.segmentSlot]: !isVertical,
  });

  const actionClass = (active = false) => {
    if (isTable) {
      return tableRowActionStyles.actionButton;
    }

    if (isVertical) {
      return classNames(stackStyles.overlayAction, {
        [stackStyles.overlayActionMobile]: useMobileTapPadding,
      });
    }

    return classNames(segmentedStyles.segment, styles.actionSegment, {
      [segmentedStyles.active]: active,
    });
  };

  return {
    isTable,
    isVertical,
    slotClass,
    actionClass,
  };
};
