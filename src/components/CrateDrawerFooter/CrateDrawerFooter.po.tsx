jest.mock("src/api/urls");

import { CrateDrawerProvider } from "src/components/CrateDrawer/CrateDrawer.context";
import {
  crateDrawerMockApi,
  setupCrateDrawerApiMocks,
} from "src/components/CrateDrawer/CrateDrawerApi.po";
import { CrateDrawerFooter } from "src/components/CrateDrawerFooter/CrateDrawerFooter.component";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";

export class CrateDrawerFooterPageObject {
  readonly mockApi = crateDrawerMockApi;

  setupMocks(): void {
    setupCrateDrawerApiMocks();
  }

  renderFooter(): RenderResult {
    return render(
      <CrateDrawerProvider>
        <CrateDrawerFooter />
      </CrateDrawerProvider>,
      {
        wrapper: ({ children }) => (
          <TestProviders
            authInitialState={testAuthenticatedAuthState}
            includeCollectionSync={false}
          >
            {children}
          </TestProviders>
        ),
      },
    );
  }
}
