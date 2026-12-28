"use client";

import {
  COLLECTION_COMMAND_BETA_CHIP_ARIA_LABEL,
  COLLECTION_COMMAND_BETA_CHIP_LABEL,
  COLLECTION_COMMAND_BETA_CHIP_TOOLTIP,
} from "src/constants/collectionCommand.constants";
import { badgeClasses } from "src/ui/Badge/badgeClasses";
import { Tooltip } from "src/ui/Tooltip/tooltipCompound";
import styles from "./CollectionCommandBetaChip.module.css";

export const CollectionCommandBetaChip = () => (
  <Tooltip.Provider closeDelay={80} delay={300}>
    <Tooltip.Root>
      <Tooltip.Trigger
        type="button"
        className={badgeClasses("muted", styles.betaChip)}
        data-testid="fmdCollectionCommandBetaChip"
        aria-label={COLLECTION_COMMAND_BETA_CHIP_ARIA_LABEL}
      >
        {COLLECTION_COMMAND_BETA_CHIP_LABEL}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner align="end" side="bottom">
          <Tooltip.Popup wide>
            {COLLECTION_COMMAND_BETA_CHIP_TOOLTIP}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
);
