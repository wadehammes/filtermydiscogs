import type { RenderResult } from "@testing-library/react";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { render } from "test-utils";
import { AxeDevRuntime } from "./AxeDevRuntime.component";

export class AxeDevRuntimePageObject extends BasePageObject {
  constructor(props: BasePageObjectProps = {}) {
    super(props);
    jest.resetAllMocks();
  }

  renderAxeDevRuntime(): RenderResult {
    return render(<AxeDevRuntime />);
  }
}
