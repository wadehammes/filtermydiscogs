import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { DomChartDefinition } from "@tanstack/charts";
import { TanstackChartPageObject } from "src/components/TanstackChart/TanstackChart.po";
import { distributionDataFactory } from "src/tests/factories/DistributionData.factory";
import {
  createVerticalBarChartDefinition,
  withBarColors,
} from "src/utils/tanstackCharts";

jest.mock("src/hooks/useScrollRevealInView.hook", () => ({
  useScrollRevealInView: () => ({
    ref: () => {},
    inView: true,
  }),
}));

const emptyDefinition = {
  chart: () => ({
    marks: [],
    scales: { x: null, y: null },
  }),
} as DomChartDefinition;

describe("TanstackChart", () => {
  const po = new TanstackChartPageObject();

  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get() {
        return 480;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", {
      configurable: true,
      get() {
        return 240;
      },
    });
    class ResizeObserverMock {
      observe = jest.fn();
      disconnect = jest.fn();
    }
    global.ResizeObserver =
      ResizeObserverMock as unknown as typeof ResizeObserver;
  });

  it("mounts RendererChart when animateOnView is disabled and layout is measured", async () => {
    const { findByTestId } = po.renderChart(emptyDefinition, {
      ariaLabel: "Empty chart",
    });
    expect(
      await findByTestId("fmdTanstackRendererChartStub"),
    ).toBeInTheDocument();
  });

  it("wires onBarLabelSelect through chart onSelect", async () => {
    const onBarLabelSelect = jest.fn();
    const definition = createVerticalBarChartDefinition({
      data: withBarColors(
        [
          distributionDataFactory.build({
            label: "Techno",
            value: 3,
            count: 3,
          }),
        ],
        ["#111"],
      ),
    });
    const { findByTestId, getByTestId } = po.renderChart(definition, {
      onBarLabelSelect,
    });
    await findByTestId("fmdTanstackRendererChartStub");
    getByTestId("fmdTanstackRendererChartStub").click();
    expect(onBarLabelSelect).toHaveBeenCalledWith("Techno");
  });
});
