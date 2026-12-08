import type { RenderResult } from "@testing-library/react";
import {
  DrawerLoadRetry,
  type DrawerLoadRetryProps,
} from "src/components/DrawerLoadRetry/DrawerLoadRetry.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { render } from "test-utils";

export type DrawerLoadRetryRenderProps = Partial<DrawerLoadRetryProps>;

export class DrawerLoadRetryPageObject extends BasePageObject {
  public testId = "fmdDrawerLoadRetry";
  public onRetry = jest.fn();

  constructor(props: BasePageObjectProps = {}) {
    super(props);
    this.onRetry.mockReset();
  }

  private drawerLoadRetryElement(overrides: DrawerLoadRetryRenderProps = {}) {
    return (
      <DrawerLoadRetry
        title="Couldn't load your crates"
        onRetry={this.onRetry}
        testId={this.testId}
        {...overrides}
      />
    );
  }

  renderDrawerLoadRetry(
    overrides: DrawerLoadRetryRenderProps = {},
  ): RenderResult {
    return render(this.drawerLoadRetryElement(overrides));
  }

  renderDrawerLoadRetryWithDefaults(): RenderResult {
    return render(
      <DrawerLoadRetry
        title="Couldn't load your crates"
        onRetry={this.onRetry}
        isRetrying
      />,
    );
  }
}
