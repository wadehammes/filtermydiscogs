import type { RenderResult } from "@testing-library/react";
import { AboutClient } from "src/components/About/AboutClient.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { render } from "test-utils";

jest.mock("src/hooks/useHashScrollOnMount.hook", () => ({
  useHashScrollOnMount: jest.fn(),
}));

jest.mock(
  "src/components/DonationCheckoutForm/DonationCheckoutForm.component",
  () => ({
    DonationCheckoutForm: () => null,
  }),
);

export class AboutClientPageObject extends BasePageObject {
  public testId = "fmdAbout";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    jest.clearAllMocks();
  }

  renderAboutClient = (): RenderResult => render(<AboutClient />);
}
