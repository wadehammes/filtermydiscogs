import { jest } from "@jest/globals";
import type { RenderResult } from "@testing-library/react";
import type { SupportProjectNavLinkProps } from "src/components/SupportProjectNavLink/SupportProjectNavLink.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { createMockAppRouter } from "src/tests/mocks/mockAppRouter.mock";
import { render } from "test-utils";
import { SupportProjectNavLink } from "./SupportProjectNavLink.component";

jest.mock("next/navigation", () => ({
  useRouter: () => createMockAppRouter(),
}));

export type SupportProjectNavLinkRenderProps = Pick<
  SupportProjectNavLinkProps,
  "children" | "donatePath"
>;

export class SupportProjectNavLinkPageObject extends BasePageObject {
  public testId = "fmdSupportProjectNavLink";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    jest.clearAllMocks();
  }

  private SupportProjectNavLinkElement(
    overrides: SupportProjectNavLinkRenderProps = {},
  ) {
    return <SupportProjectNavLink {...overrides} />;
  }

  renderSupportProjectNavLink(
    overrides: SupportProjectNavLinkRenderProps = {},
  ): RenderResult {
    return render(this.SupportProjectNavLinkElement(overrides));
  }

  rerenderSupportProjectNavLink(
    rerender: RenderResult["rerender"],
    overrides: SupportProjectNavLinkRenderProps = {},
  ): void {
    rerender(this.SupportProjectNavLinkElement(overrides));
  }
}
