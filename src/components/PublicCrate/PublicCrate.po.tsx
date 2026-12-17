import { api } from "src/api/urls";
import { PlaybackProvidersShell } from "src/components/PlaybackProvidersShell.component";
import { PublicCrateClient } from "src/components/PublicCrate/PublicCrateClient.component";
import {
  BasePageObject,
  type BasePageObjectProps,
} from "src/tests/BasePageObject.po";
import { createMockAppRouter } from "src/tests/mocks/mockAppRouter.mock";
import {
  TestProviders,
  testUnauthenticatedAuthState,
} from "src/tests/utils/testProviders";
import type {
  CrateWithReleasesResponse,
  PaginationInfo,
} from "src/types/crate.types";
import type { PublicCrateSeoSummary } from "src/utils/buildPublicCrateFacetSummary";
import type { RenderResult } from "test-utils";
import { render } from "test-utils";

jest.mock("src/api/urls");

const mockUsePathname = jest.fn(
  () => "/crate/ab65c378-fab9-42c0-96bb-c308d413cbbb",
);

jest.mock("next/navigation", () => ({
  ...jest.requireActual<typeof import("next/navigation")>("next/navigation"),
  usePathname: () => mockUsePathname(),
  useRouter: () => createMockAppRouter(),
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("src/components/ReleaseCardGrid/ReleaseCardGrid.component", () => ({
  ReleaseCardGrid: () => <div data-testid="fmdReleaseCardGridMock" />,
}));

jest.mock(
  "src/components/PublicReleaseModal/PublicReleaseModal.component",
  () => ({
    PublicReleaseModal: () => null,
  }),
);

jest.mock(
  "src/components/LoginConnectButton/LoginConnectButton.component",
  () => ({
    LoginConnectButton: () => null,
  }),
);

export const publicCrateMockApi = jest.mocked(api);

export const buildPublicCratePagination = (total: number): PaginationInfo => ({
  page: 1,
  pageSize: total,
  total,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
});

export class PublicCratePageObject extends BasePageObject {
  readonly testId = "fmdPublicCrate";
  readonly crateId = "ab65c378-fab9-42c0-96bb-c308d413cbbb";
  readonly mockApi = publicCrateMockApi;

  constructor(props: BasePageObjectProps = {}) {
    super(props);
  }

  setPathname(pathname: string): void {
    mockUsePathname.mockReturnValue(pathname);
  }

  renderPublicCrate(
    crateId = this.crateId,
    options?: {
      initialPublicCrate?: CrateWithReleasesResponse;
      seoSummary?: PublicCrateSeoSummary;
    },
  ): RenderResult {
    return render(
      <PlaybackProvidersShell>
        <PublicCrateClient
          crateId={crateId}
          {...(options?.initialPublicCrate !== undefined
            ? { initialPublicCrate: options.initialPublicCrate }
            : {})}
          {...(options?.seoSummary !== undefined
            ? { seoSummary: options.seoSummary }
            : {})}
        />
      </PlaybackProvidersShell>,
      {
        wrapper: ({ children }) => (
          <TestProviders
            authInitialState={testUnauthenticatedAuthState}
            includeCollectionSync={false}
          >
            {children}
          </TestProviders>
        ),
      },
    );
  }
}
