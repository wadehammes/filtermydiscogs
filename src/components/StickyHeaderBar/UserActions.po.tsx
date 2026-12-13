import { api } from "src/api/urls";
import { UserActions } from "src/components/StickyHeaderBar/UserActions";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { crateMutationSuccessFactory } from "src/tests/factories/CrateMutationSuccess.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { setupDefaultCrateApiMocks } from "src/tests/mocks/setupDefaultCrateApiMocks";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import { openWhatsNewDialog } from "src/utils/whatsNewDialogBridge";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";

jest.mock("src/utils/whatsNewDialogBridge", () => ({
  openWhatsNewDialog: jest.fn(),
}));

jest.mock("src/api/urls");

const mockApi = jest.mocked(api);

export type UserActionsRenderProps = {
  variant?: "mobile" | "desktop";
  showMosaic?: boolean;
  showUsername?: boolean;
  showSubmitBugReport?: boolean;
  onSubmitBugReport?: () => void;
};

const mockOpenWhatsNewDialog = jest.mocked(openWhatsNewDialog);

export class UserActionsPageObject extends BasePageObject {
  public username = "testuser";
  mockApi = mockApi;
  mockOpenWhatsNewDialog = mockOpenWhatsNewDialog;

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    setupDefaultCrateApiMocks(mockApi);
    mockApiResponse(
      true,
      mockApi.logout,
      crateMutationSuccessFactory.build(),
      new Error("Logout failed"),
    );
  }

  renderUserActions(overrides: UserActionsRenderProps = {}): RenderResult {
    return render(<UserActions {...overrides} />, {
      wrapper: ({ children }) => (
        <TestProviders
          authInitialState={testAuthenticatedAuthState}
          includeCollectionSync={false}
        >
          {children}
        </TestProviders>
      ),
    });
  }
}
