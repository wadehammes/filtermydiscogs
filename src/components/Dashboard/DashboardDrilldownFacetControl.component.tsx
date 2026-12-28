"use client";

import type { ReactNode } from "react";
import { Tooltip } from "src/ui/Tooltip/Tooltip.component";
import {
  buildDashboardDrilldownAriaLabel,
  buildDashboardDrilldownTooltip,
} from "src/utils/dashboardDrilldownCopy";

interface DashboardDrilldownFacetControlProps {
  children: ReactNode;
  className?: string;
  filterLabel: string;
  onPress: () => void;
  visibleActionLabel: string;
}

export const DashboardDrilldownFacetControl = ({
  children,
  className,
  filterLabel,
  onPress,
  visibleActionLabel,
}: DashboardDrilldownFacetControlProps) => {
  const tooltip = buildDashboardDrilldownTooltip(filterLabel);
  const ariaLabel = buildDashboardDrilldownAriaLabel(
    visibleActionLabel,
    filterLabel,
  );

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        aria-label={ariaLabel}
        className={className}
        onClick={onPress}
        type="button"
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner align="center" side="top">
          <Tooltip.Popup wide>{tooltip}</Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
};
