import { beforeEach, describe, expect, it } from "@jest/globals";
import { api } from "src/api/urls";
import { usePublicReleaseModalReleaseDetailQuery } from "src/components/ReleaseModal/usePublicReleaseModalReleaseDetailQuery.hook";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { mockApiResponse } from "src/tests/mocks/mockApiResponse";
import { setupDefaultCrateApiMocks } from "src/tests/mocks/setupDefaultCrateApiMocks";
import { renderFeatureHook } from "src/tests/utils/test-utils";
import { waitFor } from "test-utils";

jest.mock("src/api/urls");

const mockApi = jest.mocked(api);
const RELEASE_ID = "249504";
const apiError = new Error("API request failed");

describe("usePublicReleaseModalReleaseDetailQuery", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupDefaultCrateApiMocks(mockApi);
    mockApiResponse(
      true,
      mockApi.discogsRelease,
      discogsReleaseJsonFactory.withTracklistAndVideos({
        id: Number(RELEASE_ID),
      }),
      apiError,
    );
  });

  it("when enabled, loads release detail via the public discogs release query", async () => {
    const { result } = renderFeatureHook(() =>
      usePublicReleaseModalReleaseDetailQuery({
        releaseIdString: RELEASE_ID,
        enabled: true,
      }),
    );

    expect(result.current.isLoading).toBe(true);
    expect(mockApi.discogsRelease).toHaveBeenCalledWith(RELEASE_ID, {
      publicShare: true,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.releaseDetail?.tracklist?.length).toBeGreaterThan(
        0,
      );
    });
    expect(result.current.isError).toBe(false);
  });

  it("when disabled, does not fetch release detail", () => {
    const { result } = renderFeatureHook(() =>
      usePublicReleaseModalReleaseDetailQuery({
        releaseIdString: RELEASE_ID,
        enabled: false,
      }),
    );

    expect(result.current.isLoading).toBe(false);
    expect(result.current.releaseDetail).toBeUndefined();
    expect(mockApi.discogsRelease).not.toHaveBeenCalled();
  });
});
