"use client";

import classNames from "classnames";
import focusRingStyles from "src/ui/FocusRing/focus-ring.module.css";
import { Tooltip } from "src/ui/Tooltip/Tooltip.component";
import {
  formatUserTrackListenTooltip,
  type UserTrackStatCounts,
} from "src/utils/userTrack";
import styles from "./ReleaseTracklist.module.css";
import listenStatStyles from "./ReleaseTracklistListenStat.module.css";

interface ReleaseTracklistListenStatProps {
  label: string;
  stats: UserTrackStatCounts;
}

export const ReleaseTracklistListenStat = ({
  label,
  stats,
}: ReleaseTracklistListenStatProps) => (
  <Tooltip.Root>
    <Tooltip.Trigger
      className={classNames(
        focusRingStyles.focusring,
        styles.trackStats,
        listenStatStyles.trigger,
      )}
      data-testid="fmdReleaseTracklistListenStat"
    >
      {label}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner align="end" side="top">
        <Tooltip.Popup>{formatUserTrackListenTooltip(stats)}</Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>
);
