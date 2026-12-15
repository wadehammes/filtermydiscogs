import { beforeEach, describe, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { api } from "src/api/urls";
import { useReleaseOpenHandler } from "src/hooks/useReleaseOpenHandler.hook";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { setupDefaultCrateApiMocks } from "src/tests/mocks/setupDefaultCrateApiMocks";
import { setupFetchDiscogsReleaseMock } from "src/tests/mocks/setupFetchDiscogsReleaseMock";
import {
  expectNoReleaseOpenPrefetchAfterHover,
  expectReleaseOpenPrefetchAfterHover,
  setupReleaseOpenPrefetchHoverTimers,
  teardownReleaseOpenPrefetchHoverTimers,
} from "src/tests/utils/expectReleaseOpenPrefetchOnHover";
import {
  TestProviders,
  testAuthenticatedAuthState,
} from "src/tests/utils/testProviders";
import { definedProps } from "src/utils/definedProps";
import { parseReleaseId } from "src/utils/releaseNotes";
import { render, screen, waitFor } from "test-utils";

jest.mock("src/api/urls");

const mockApi = jest.mocked(api);
const apiError = new Error("API request failed");

const ReleaseOpenPrefetchProbe = ({
  onReleaseClick,
  prefetchPublicShare = false,
}: {
  onReleaseClick?: (instanceId: string) => void;
  prefetchPublicShare?: boolean;
}) => {
  const release = releaseFactory.withTitle("Hook Prefetch Album", 249504);
  const { prefetchPointerProps } = useReleaseOpenHandler({
    release,
    onReleaseClick,
    prefetchPublicShare,
  });

  return (
    <div
      data-testid="fmdReleaseOpenPrefetchProbe"
      {...definedProps(prefetchPointerProps ?? {})}
    />
  );
};

describe("useReleaseOpenHandler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupDefaultCrateApiMocks(mockApi);
    setupFetchDiscogsReleaseMock(
      mockApi,
      discogsReleaseJsonFactory.withTracklistAndVideos({ id: 249504 }),
    );
    mockApiResponse(
      true,
      mockApi.discogsRelease,
      discogsReleaseJsonFactory.withTracklistAndVideos({ id: 249504 }),
      apiError,
    );
  });

  it("prefetches release detail when prefetchPointerProps fire on hover", async () => {
    const onReleaseClick = jest.fn();
    const user = setupReleaseOpenPrefetchHoverTimers();

    render(<ReleaseOpenPrefetchProbe onReleaseClick={onReleaseClick} />, {
      wrapper: ({ children }) => (
        <TestProviders
          authInitialState={testAuthenticatedAuthState}
          includeCollectionSync={false}
        >
          {children}
        </TestProviders>
      ),
    });

    try {
      await expectReleaseOpenPrefetchAfterHover({
        hoverTarget: screen.getByTestId("fmdReleaseOpenPrefetchProbe"),
        mockDiscogsRelease: mockApi.discogsRelease,
        user,
      });
    } finally {
      teardownReleaseOpenPrefetchHoverTimers();
    }
  });

  it("prefetches release detail on pointer down without waiting for hover", async () => {
    const release = releaseFactory.withTitle("Pointer Down Album", 249504);
    const releaseId = parseReleaseId(release);
    const onReleaseClick = jest.fn();
    const user = userEvent.setup();

    render(<ReleaseOpenPrefetchProbe onReleaseClick={onReleaseClick} />, {
      wrapper: ({ children }) => (
        <TestProviders
          authInitialState={testAuthenticatedAuthState}
          includeCollectionSync={false}
        >
          {children}
        </TestProviders>
      ),
    });

    await user.pointer({
      keys: "[MouseLeft>]",
      target: screen.getByTestId("fmdReleaseOpenPrefetchProbe"),
    });

    await waitFor(() => {
      expect(mockApi.discogsRelease).toHaveBeenCalledWith(String(releaseId), {
        publicShare: false,
      });
    });
  });

  it("prefetches release detail with publicShare when prefetchPublicShare is true", async () => {
    const onReleaseClick = jest.fn();
    const user = setupReleaseOpenPrefetchHoverTimers();

    render(
      <ReleaseOpenPrefetchProbe
        onReleaseClick={onReleaseClick}
        prefetchPublicShare
      />,
      {
        wrapper: ({ children }) => (
          <TestProviders
            authInitialState={testAuthenticatedAuthState}
            includeCollectionSync={false}
          >
            {children}
          </TestProviders>
        ),
      },
    );

    try {
      await expectReleaseOpenPrefetchAfterHover({
        hoverTarget: screen.getByTestId("fmdReleaseOpenPrefetchProbe"),
        mockDiscogsRelease: mockApi.discogsRelease,
        user,
      });
      expect(mockApi.discogsRelease).toHaveBeenCalledWith("249504", {
        publicShare: true,
      });
    } finally {
      teardownReleaseOpenPrefetchHoverTimers();
    }
  });

  it("does not prefetch release detail when onReleaseClick is omitted", async () => {
    const user = setupReleaseOpenPrefetchHoverTimers();

    render(<ReleaseOpenPrefetchProbe />, {
      wrapper: ({ children }) => (
        <TestProviders
          authInitialState={testAuthenticatedAuthState}
          includeCollectionSync={false}
        >
          {children}
        </TestProviders>
      ),
    });

    try {
      await expectNoReleaseOpenPrefetchAfterHover({
        hoverTarget: screen.getByTestId("fmdReleaseOpenPrefetchProbe"),
        mockDiscogsRelease: mockApi.discogsRelease,
        user,
      });
    } finally {
      teardownReleaseOpenPrefetchHoverTimers();
    }
  });
});
