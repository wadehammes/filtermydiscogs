import type { RenderResult } from "@testing-library/react";
import type { AuthState } from "src/context/auth.context";
import { runSubmitBugReport } from "src/lib/sentry/runSubmitBugReport.client";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { render } from "test-utils";
import { ContactPageClient } from "./ContactPageClient.component";

jest.mock("src/lib/sentry/runSubmitBugReport.client", () => ({
  runSubmitBugReport: jest.fn(),
}));

export class ContactPageClientPageObject extends BasePageObject {
  public testId = "fmdContactPage";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    jest.clearAllMocks();
  }

  mockSubmitBugReport = () => jest.mocked(runSubmitBugReport);

  renderContactPageClient(
    options: { signedIn?: boolean; authInitialState?: AuthState } = {},
  ): RenderResult {
    return render(
      <ContactPageClient />,
      options.signedIn
        ? {
            skipInitialAuthCheck: true,
            authInitialState:
              options.authInitialState ?? testAuthenticatedAuthState,
          }
        : { skipInitialAuthCheck: true },
    );
  }
}
