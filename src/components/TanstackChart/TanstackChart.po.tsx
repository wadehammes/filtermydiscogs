import type { DomChartDefinition } from "@tanstack/charts";
import { TanstackChart } from "src/components/TanstackChart/TanstackChart.component";
import { render } from "test-utils";

export class TanstackChartPageObject {
  renderChart = (
    definition: DomChartDefinition,
    options?: {
      ariaLabel?: string;
      animateOnView?: boolean;
      onBarLabelSelect?: (label: string) => void;
    },
  ) => {
    const onBarLabelSelect = options?.onBarLabelSelect;
    return render(
      <TanstackChart
        definition={definition}
        ariaLabel={options?.ariaLabel ?? "Test chart"}
        animateOnView={options?.animateOnView ?? false}
        height={240}
        {...(onBarLabelSelect ? { onBarLabelSelect } : {})}
      />,
    );
  };
}
