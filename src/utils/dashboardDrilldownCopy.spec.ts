import { describe, expect, it } from "@jest/globals";
import {
  buildDashboardDrilldownAriaLabel,
  buildDashboardDrilldownTooltip,
} from "src/utils/dashboardDrilldownCopy";

describe("buildDashboardDrilldownTooltip", () => {
  it("when given a filter label, explains collection navigation", () => {
    expect(buildDashboardDrilldownTooltip("House")).toBe(
      "Open your collection filtered by House",
    );
  });
});

describe("buildDashboardDrilldownAriaLabel", () => {
  it("when given visible action copy, prefixes the drilldown tooltip", () => {
    expect(buildDashboardDrilldownAriaLabel("In collection", "Techno")).toBe(
      "In collection, Open your collection filtered by Techno",
    );
  });
});
