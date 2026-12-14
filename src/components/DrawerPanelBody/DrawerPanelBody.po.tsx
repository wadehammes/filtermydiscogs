import type { RenderResult } from "@testing-library/react";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { definedProps } from "src/utils/definedProps";
import { render } from "test-utils";
import { DrawerPanelBody } from "./DrawerPanelBody.component";

export type DrawerPanelBodyRenderProps = {
  children?: React.ReactNode;
  testId?: string;
};

export class DrawerPanelBodyPageObject extends BasePageObject {
  public testId = "fmdDrawerPanelBody";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    jest.resetAllMocks();
  }

  private DrawerPanelBodyElement(overrides: DrawerPanelBodyRenderProps = {}) {
    return (
      <DrawerPanelBody {...definedProps({ testId: overrides.testId })}>
        {overrides.children ?? null}
      </DrawerPanelBody>
    );
  }

  renderDrawerPanelBody(
    overrides: DrawerPanelBodyRenderProps = {},
  ): RenderResult {
    return render(this.DrawerPanelBodyElement(overrides));
  }

  rerenderDrawerPanelBody(
    rerender: RenderResult["rerender"],
    overrides: DrawerPanelBodyRenderProps = {},
  ): void {
    rerender(this.DrawerPanelBodyElement(overrides));
  }
}
