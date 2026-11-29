"use client";

import { Tooltip } from "@base-ui/react/tooltip";
import {
  COLLECTION_COMMAND_BETA_CHIP_ARIA_LABEL,
  COLLECTION_COMMAND_BETA_CHIP_LABEL,
  COLLECTION_COMMAND_BETA_CHIP_TOOLTIP,
} from "src/constants/collectionCommand.constants";
import tooltipStyles from "src/styles/modules/base-ui-tooltip.module.css";
import styles from "./CollectionCommandBetaChip.module.css";

export const CollectionCommandBetaChip = () => (
  <Tooltip.Provider closeDelay={80} delay={300}>
    <Tooltip.Root>
      <Tooltip.Trigger
        type="button"
        className={styles.betaChip}
        data-testid="fmdCollectionCommandBetaChip"
        aria-label={COLLECTION_COMMAND_BETA_CHIP_ARIA_LABEL}
      >
        {COLLECTION_COMMAND_BETA_CHIP_LABEL}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner
          align="end"
          className={tooltipStyles.tooltippositioner}
          side="bottom"
        >
          <Tooltip.Popup className={tooltipStyles.tooltippopupwide}>
            {COLLECTION_COMMAND_BETA_CHIP_TOOLTIP}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
);
