export const buildDashboardDrilldownTooltip = (filterLabel: string): string =>
  `Open your collection filtered by ${filterLabel}`;

export const buildDashboardDrilldownAriaLabel = (
  visibleActionLabel: string,
  filterLabel: string,
): string =>
  `${visibleActionLabel}, ${buildDashboardDrilldownTooltip(filterLabel)}`;
