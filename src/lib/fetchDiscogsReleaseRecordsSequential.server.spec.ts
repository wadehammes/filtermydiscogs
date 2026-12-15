import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { DiscogsThrottleQueueError } from "src/lib/discogsThrottleQueueError";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";

jest.mock("src/lib/fetchDiscogsReleaseRecord.server", () => ({
  fetchDiscogsReleaseRecord: jest.fn(),
}));

let fetchDiscogsReleaseRecordsSequential: typeof import("src/lib/fetchDiscogsReleaseRecordsSequential.server")["fetchDiscogsReleaseRecordsSequential"];
let mockFetchDiscogsReleaseRecord: jest.MockedFunction<
  typeof import("src/lib/fetchDiscogsReleaseRecord.server")["fetchDiscogsReleaseRecord"]
>;

describe("fetchDiscogsReleaseRecordsSequential", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    const [sequentialModule, fetchModule] = await Promise.all([
      import("src/lib/fetchDiscogsReleaseRecordsSequential.server"),
      import("src/lib/fetchDiscogsReleaseRecord.server"),
    ]);
    fetchDiscogsReleaseRecordsSequential =
      sequentialModule.fetchDiscogsReleaseRecordsSequential;
    mockFetchDiscogsReleaseRecord = jest.mocked(
      fetchModule.fetchDiscogsReleaseRecord,
    );
  });

  it("when multiple release ids are requested, fetches them sequentially and omits invalid ids", async () => {
    let inflight = 0;
    let maxInflight = 0;
    const detailA = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 101,
    });
    const detailB = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 202,
    });

    mockFetchDiscogsReleaseRecord.mockImplementation(async ({ releaseUrl }) => {
      inflight += 1;
      maxInflight = Math.max(maxInflight, inflight);
      await new Promise((resolve) => {
        setTimeout(resolve, 5);
      });
      inflight -= 1;

      if (releaseUrl.endsWith("/101")) {
        return { release: detailA, usedAuthenticatedSession: false };
      }

      return { release: detailB, usedAuthenticatedSession: false };
    });

    const result = await fetchDiscogsReleaseRecordsSequential({
      releaseIds: ["101", "not-a-id", "202"],
      useAuthenticatedSession: false,
    });

    expect(result.releases).toEqual({
      "101": detailA,
      "202": detailB,
    });
    expect(result.incomplete).toBe(false);
    expect(mockFetchDiscogsReleaseRecord).toHaveBeenCalledTimes(2);
    expect(maxInflight).toBe(1);
  });

  it("when throttle queue times out mid-batch, returns partial releases", async () => {
    const detailA = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 101,
    });

    mockFetchDiscogsReleaseRecord
      .mockResolvedValueOnce({
        release: detailA,
        usedAuthenticatedSession: false,
      })
      .mockRejectedValueOnce(new DiscogsThrottleQueueError());

    const result = await fetchDiscogsReleaseRecordsSequential({
      releaseIds: ["101", "202"],
      useAuthenticatedSession: false,
    });

    expect(result.releases).toEqual({ "101": detailA });
    expect(result.incomplete).toBe(true);
    expect(result.retryAfterSeconds).toBe(5);
  });

  it("when Discogs returns 429 for one id, omits that id and marks incomplete", async () => {
    const detailA = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 101,
    });
    const rateLimited = Object.assign(new Error("Too many requests"), {
      status: 429,
    });

    mockFetchDiscogsReleaseRecord
      .mockResolvedValueOnce({
        release: detailA,
        usedAuthenticatedSession: false,
      })
      .mockRejectedValueOnce(rateLimited)
      .mockResolvedValueOnce({
        release: discogsReleaseJsonFactory.withTracklistAndVideos({ id: 303 }),
        usedAuthenticatedSession: false,
      });

    const result = await fetchDiscogsReleaseRecordsSequential({
      releaseIds: ["101", "202", "303"],
      useAuthenticatedSession: false,
    });

    expect(result.releases["101"]).toEqual(detailA);
    expect(result.releases["303"]).toBeDefined();
    expect(result.releases["202"]).toBeUndefined();
    expect(result.incomplete).toBe(true);
  });
});
