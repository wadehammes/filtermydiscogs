jest.mock("src/api/urls");

import type { ReactElement } from "react";
import {
  crateDrawerMockApi,
  setupCrateDrawerApiMocks,
} from "src/components/CrateDrawer/CrateDrawerApi.po";
import { renderCrateDrawerTree } from "src/components/CrateDrawer/crateDrawerTestRender";
import { CrateDetailActionsMenu } from "src/components/Crates/CrateDetailActionsMenu.component";
import type { RenderResult } from "test-utils";

export class CrateDetailActionsMenuPageObject {
  readonly mockApi = crateDrawerMockApi;

  setupMocks(): void {
    setupCrateDrawerApiMocks();
  }

  renderMenu(ui: ReactElement = <CrateDetailActionsMenu />): RenderResult {
    return renderCrateDrawerTree(ui);
  }
}
