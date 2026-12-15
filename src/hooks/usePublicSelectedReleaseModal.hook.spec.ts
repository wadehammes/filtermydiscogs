import { beforeEach, describe, expect, it } from "@jest/globals";
import { usePathname, useRouter } from "next/navigation";
import { api } from "src/api/urls";
import { usePublicSelectedReleaseModal } from "src/hooks/useSelectedReleaseModal.hook";
import { applyUrl } from "src/hooks/useSelectedReleaseModal.hook.spec.helpers";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { createMockAppRouter } from "src/tests/mocks/mockAppRouter.mock";
import { setupFetchDiscogsReleaseMock } from "src/tests/mocks/setupFetchDiscogsReleaseMock";
import { parseReleaseId } from "src/utils/releaseNotes";
import { act, renderHookWithTestProviders, waitFor } from "test-utils";

jest.mock("src/api/urls");

jest.mock(
  "src/components/ReleaseModal/useSimilarReleasesPageState.hook",
  () => ({
    clearSimilarReleasesPageIndexByAnchor: jest.fn(),
  }),
);

jest.mock("react", () => {
  const actual = jest.requireActual<typeof import("react")>("react");

  return {
    ...actual,
    startTransition: jest.fn((callback: () => void) => {
      callback();
    }),
  };
});

jest.mock("src/utils/scheduleIdleWork", () => {
  const actual = jest.requireActual<
    typeof import("src/utils/scheduleIdleWork")
  >("src/utils/scheduleIdleWork");

  return {
    ...actual,
    scheduleAfterNextPaint: (work: () => void) => {
      work();
      return () => undefined;
    },
  };
});

const mockApi = jest.mocked(api);
const mockUseRouter = jest.mocked(useRouter);
const mockUsePathname = jest.mocked(usePathname);

describe("usePublicSelectedReleaseModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupFetchDiscogsReleaseMock(
      mockApi,
      discogsReleaseJsonFactory.withTracklistAndVideos(),
    );
    mockUsePathname.mockReturnValue("/crate/demo-crate-id");
    applyUrl("/crate/demo-crate-id");
  });

  it("resolves the selected release from public crate fallback data only", async () => {
    const releases = releaseFactory.buildList(1);
    const mockPush = jest.fn();
    const mockRouter = createMockAppRouter({ push: mockPush });

    mockUseRouter.mockReturnValue(mockRouter);

    const { result } = renderHookWithTestProviders(() =>
      usePublicSelectedReleaseModal({ fallbackReleases: releases }),
    );

    act(() => {
      result.current.handleReleaseClick(String(releases[0]?.instance_id));
    });

    expect(result.current.selectedRelease?.instance_id).toBe(
      releases[0]?.instance_id,
    );
    expect(mockApi.discogsCollection).not.toHaveBeenCalled();
    const releaseId = releases[0] ? parseReleaseId(releases[0]) : null;
    await waitFor(() => {
      expect(mockApi.discogsRelease).toHaveBeenCalledWith(String(releaseId), {
        publicShare: true,
      });
    });
  });

  it("ignores unknown instance ids without touching the collection API", () => {
    const releases = releaseFactory.buildList(1);

    applyUrl("/crate/demo-crate-id?instance=unknown");

    const { result } = renderHookWithTestProviders(() =>
      usePublicSelectedReleaseModal({ fallbackReleases: releases }),
    );

    expect(result.current.selectedReleaseId).toBe("unknown");
    expect(result.current.selectedRelease).toBeNull();
    expect(mockApi.discogsCollection).not.toHaveBeenCalled();
  });
});
