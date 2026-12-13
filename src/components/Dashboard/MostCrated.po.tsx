import { api } from "src/api/urls";
import { MostCrated } from "src/components/Dashboard/MostCrated.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { mostCratedReleaseFactory } from "src/tests/factories/MostCratedRelease.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import type { MostCratedRelease } from "src/types/dashboard.types";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";

jest.mock("src/api/urls", () => ({
  api: {
    mostCratedReleases: jest.fn(),
  },
}));

const mockApi = jest.mocked(api);
const mostCratedApiError = new Error("Most crated API request failed");

export type MostCratedRenderOptions = {
  releases?: MostCratedRelease[];
};

export class MostCratedPageObject extends BasePageObject {
  public testId = "fmdMostCrated";

  constructor(props: BasePageObjectProps = {}) {
    super(props);
  }

  buildDefaultReleases(): MostCratedRelease[] {
    const multiCrateRelease = mostCratedReleaseFactory.fromRelease(
      releaseFactory.withTitle("Shared Crate Favorite", 880_001),
      { crate_count: 3 },
    );
    const singleCrateRelease = mostCratedReleaseFactory.fromRelease(
      releaseFactory.withTitle("Solo Crate Pick", 880_002),
      { crate_count: 1 },
    );

    return [multiCrateRelease, singleCrateRelease];
  }

  mockMostCratedSuccess(releases: MostCratedRelease[]): void {
    mockApiResponse(
      true,
      mockApi.mostCratedReleases,
      releases,
      mostCratedApiError,
    );
  }

  renderMostCrated(options: MostCratedRenderOptions = {}): RenderResult {
    const releases = options.releases ?? this.buildDefaultReleases();
    this.mockMostCratedSuccess(releases);

    return render(<MostCrated />, {
      wrapper: ({ children }) => (
        <TestProviders authInitialState={testAuthenticatedAuthState}>
          {children}
        </TestProviders>
      ),
    });
  }
}
