jest.mock("src/api/urls");

import type { ReactElement } from "react";
import { CrateDrawerProvider } from "src/components/CrateDrawer/CrateDrawer.context";
import {
  crateDrawerMockApi,
  setupCrateDrawerApiMocks,
} from "src/components/CrateDrawer/CrateDrawerApi.po";
import { CrateSetNotesScratchpad } from "src/components/CrateSetNotesScratchpad/CrateSetNotesScratchpad.component";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";

export class CrateSetNotesScratchpadPageObject {
  readonly mockApi = crateDrawerMockApi;

  setupMocks(): void {
    setupCrateDrawerApiMocks();
  }

  renderScratchpad(
    ui: ReactElement = <CrateSetNotesScratchpad />,
  ): RenderResult {
    return render(<CrateDrawerProvider>{ui}</CrateDrawerProvider>, {
      wrapper: ({ children }) => (
        <TestProviders authInitialState={testAuthenticatedAuthState}>
          {children}
        </TestProviders>
      ),
    });
  }
}
