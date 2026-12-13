import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { DashboardDrilldownFacetControlPageObject } from "src/components/Dashboard/DashboardDrilldownFacetControl.po";
import { screen } from "test-utils";

let po: DashboardDrilldownFacetControlPageObject;

describe("DashboardDrilldownFacetControl", () => {
  beforeEach(() => {
    po = new DashboardDrilldownFacetControlPageObject();
  });

  it("when visible action copy is provided, prefixes the drilldown aria-label", () => {
    po.renderDashboardDrilldownFacetControl();

    expect(
      screen.getByRole("button", {
        name: "In collection, Open your collection filtered by Techno",
      }),
    ).toBeInTheDocument();
  });

  it("when the control is pressed, runs onPress", async () => {
    const onPress = jest.fn();
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    po.renderDashboardDrilldownFacetControl({ onPress });

    await user.click(screen.getByRole("button", { name: /In collection/i }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
