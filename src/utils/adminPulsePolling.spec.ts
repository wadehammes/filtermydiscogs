import { afterEach, describe, expect, it } from "@jest/globals";
import {
  ADMIN_PULSE_POLL_INTERVAL_MS,
  ADMIN_STATS_POLL_INTERVAL_MS,
} from "src/constants/adminPulse.constants";
import {
  adminPulseRefetchIntervalMs,
  adminStatsRefetchIntervalMs,
} from "src/utils/adminPulsePolling";

describe("adminPulseRefetchIntervalMs", () => {
  afterEach(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
  });

  it("when polling is disabled, returns false", () => {
    expect(adminPulseRefetchIntervalMs(false)).toBe(false);
  });

  it("when the document is hidden, returns false", () => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });

    expect(adminPulseRefetchIntervalMs(true)).toBe(false);
  });

  it("when polling is enabled and the tab is visible, returns the pulse interval", () => {
    expect(adminPulseRefetchIntervalMs(true)).toBe(
      ADMIN_PULSE_POLL_INTERVAL_MS,
    );
  });
});

describe("adminStatsRefetchIntervalMs", () => {
  it("when live refresh is on and the tab is visible, returns the stats interval", () => {
    expect(adminStatsRefetchIntervalMs(true)).toBe(
      ADMIN_STATS_POLL_INTERVAL_MS,
    );
  });
});
