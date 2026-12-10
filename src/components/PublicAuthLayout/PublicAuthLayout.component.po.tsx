import type { RenderResult } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { PublicAuthLayout } from "src/components/PublicAuthLayout/PublicAuthLayout.component";
import { BasePageObject } from "src/tests/BasePageObject.po";
import { render } from "test-utils";

export type PublicAuthLayoutRenderProps = {
  authenticatedNavPage?: "about" | "contact" | "legal";
  centerMain?: boolean;
  children?: ReactNode;
  currentPage?: "home" | "about" | "contact" | "legal";
  footer?: ReactNode;
  header?: ReactNode;
  mainAriaLabel?: string;
  omitMainLandmark?: boolean;
};

export class PublicAuthLayoutPageObject extends BasePageObject {
  readonly testId = "fmdPublicAuthLayout";

  private publicAuthLayoutElement(
    overrides: PublicAuthLayoutRenderProps = {},
  ): ReactElement {
    const {
      children = <p>Public page body</p>,
      footer,
      header,
      ...layoutProps
    } = overrides;

    return (
      <PublicAuthLayout footer={footer} header={header} {...layoutProps}>
        {children}
      </PublicAuthLayout>
    );
  }

  renderPublicAuthLayout(
    overrides: PublicAuthLayoutRenderProps = {},
  ): RenderResult {
    return render(this.publicAuthLayoutElement(overrides));
  }
}
