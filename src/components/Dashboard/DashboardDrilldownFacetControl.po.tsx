import { DashboardDrilldownFacetControl } from "src/components/Dashboard/DashboardDrilldownFacetControl.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { Tooltip } from "src/ui/Tooltip/Tooltip.component";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";

export type DashboardDrilldownFacetControlRenderOptions = {
  filterLabel?: string;
  visibleActionLabel?: string;
  onPress?: () => void;
  children?: string;
};

export class DashboardDrilldownFacetControlPageObject extends BasePageObject {
  public testId = "fmdDashboardDrilldownFacetControl";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
  }

  renderDashboardDrilldownFacetControl(
    options: DashboardDrilldownFacetControlRenderOptions = {},
  ): RenderResult {
    const {
      filterLabel = "Techno",
      visibleActionLabel = "In collection",
      onPress = () => {},
      children = "In collection",
    } = options;

    return render(
      <Tooltip.Provider>
        <DashboardDrilldownFacetControl
          filterLabel={filterLabel}
          visibleActionLabel={visibleActionLabel}
          onPress={onPress}
        >
          {children}
        </DashboardDrilldownFacetControl>
      </Tooltip.Provider>,
    );
  }
}
