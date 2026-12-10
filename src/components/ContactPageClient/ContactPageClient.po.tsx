import type { RenderResult } from "@testing-library/react";
import { runSubmitBugReport } from "src/lib/sentry/runSubmitBugReport.client";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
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

  renderContactPageClient(): RenderResult {
    return render(<ContactPageClient />);
  }
}
