import {
  ADMIN_PULSE_POLL_INTERVAL_MS,
  ADMIN_STATS_POLL_INTERVAL_MS,
} from "src/constants/adminPulse.constants";

const adminDashboardRefetchIntervalMs = (
  pollingEnabled: boolean,
  intervalMs: number,
): number | false => {
  if (!pollingEnabled) {
    return false;
  }

  if (
    typeof document !== "undefined" &&
    document.visibilityState === "hidden"
  ) {
    return false;
  }

  return intervalMs;
};

export const adminPulseRefetchIntervalMs = (
  pollingEnabled: boolean,
): number | false =>
  adminDashboardRefetchIntervalMs(pollingEnabled, ADMIN_PULSE_POLL_INTERVAL_MS);

export const adminStatsRefetchIntervalMs = (
  pollingEnabled: boolean,
): number | false =>
  adminDashboardRefetchIntervalMs(pollingEnabled, ADMIN_STATS_POLL_INTERVAL_MS);
