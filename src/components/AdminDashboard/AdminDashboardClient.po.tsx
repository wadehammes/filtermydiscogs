import type { RenderResult } from "@testing-library/react";
import { api } from "src/api/urls";
import AdminDashboardClient from "src/components/AdminDashboard/AdminDashboardClient.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { adminPulseFactory } from "src/tests/factories/AdminPulse.factory";
import { adminStatsFactory } from "src/tests/factories/AdminStats.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { testAuthenticatedAuthState } from "src/tests/utils/testAuthStates";
import { render } from "test-utils";

export const mockUseRedirectIfUnauthenticated = jest.fn(() => ({
  shouldRedirectHome: false,
  isCheckingAuth: false,
}));

jest.mock("src/hooks/useRedirectIfUnauthenticated.hook", () => ({
  useRedirectIfUnauthenticated: () => mockUseRedirectIfUnauthenticated(),
}));

jest.mock(
  "src/components/AdminDashboard/ReturningUsersChart.component",
  () => ({
    ReturningUsersChart: () => null,
  }),
);

jest.mock("src/components/GrowthAreaChart/GrowthAreaChart.component", () => ({
  GrowthAreaChart: () => null,
}));

jest.mock(
  "src/components/AdminDashboard/AdminPreferenceBreakdownPanel.component",
  () => ({
    AdminPreferenceBreakdownPanel: () => null,
  }),
);

jest.mock(
  "src/components/AdminDashboard/AdminWelcomeEmailPanel.component",
  () => ({
    AdminWelcomeEmailPanel: () => null,
  }),
);

jest.mock(
  "src/components/AdminDashboard/AdminUserLookupPanel.component",
  () => ({
    AdminUserLookupPanel: () => null,
  }),
);

jest.mock(
  "src/components/AdminYoutubeEmbedTestPanel/AdminYoutubeEmbedTestPanel.component",
  () => ({
    AdminYoutubeEmbedTestPanel: () => null,
  }),
);

jest.mock("src/api/urls", () => ({
  api: {
    adminPulse: jest.fn(),
    adminStats: jest.fn(),
  },
}));

const mockApi = jest.mocked(api);

export class AdminDashboardClientPageObject extends BasePageObject {
  public testId = "fmdAdminDashboardClient";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
  }

  renderAdminDashboardClient = (): RenderResult => {
    mockApiResponse(
      true,
      mockApi.adminStats,
      adminStatsFactory.build(),
      new Error("admin stats failed"),
    );
    mockApiResponse(
      true,
      mockApi.adminPulse,
      adminPulseFactory.build(),
      new Error("admin pulse failed"),
    );

    return render(
      <AdminDashboardClient deployment={{ playlistsFeatureEnabled: true }} />,
      {
        authInitialState: testAuthenticatedAuthState,
      },
    );
  };
}
