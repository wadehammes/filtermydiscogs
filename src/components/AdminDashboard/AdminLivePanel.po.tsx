import type { RenderResult } from "@testing-library/react";
import { AdminLivePanel } from "src/components/AdminDashboard/AdminLivePanel.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import type { AdminPulse } from "src/types/dashboard.types";
import { render } from "test-utils";

interface AdminLivePanelRenderProps {
  pulse?: AdminPulse | undefined;
  isFetching?: boolean;
  isLoading?: boolean;
  error?: Error | null;
}

export class AdminLivePanelPageObject extends BasePageObject {
  public testId = "fmdAdminLivePanel";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
  }

  renderAdminLivePanel = ({
    pulse,
    isFetching = false,
    isLoading = false,
    error = null,
  }: AdminLivePanelRenderProps = {}): RenderResult =>
    render(
      <AdminLivePanel
        error={error}
        isFetching={isFetching}
        isLoading={isLoading}
        pulse={pulse}
      />,
    );
}
