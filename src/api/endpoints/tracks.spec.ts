import { describe, expect, it } from "@jest/globals";
import { apiOkResponseFactory } from "src/tests/factories/ApiOkResponse.factory";
import { userTrackRecordBodyFactory } from "src/tests/factories/UserTrackRecordBody.factory";
import { userTrackStatsResponseFactory } from "src/tests/factories/UserTrackStatsResponse.factory";
import { userTrackYoutubeOverrideBodyFactory } from "src/tests/factories/UserTrackYoutubeOverrideBody.factory";
import {
  expectLastFetchCalledWith,
  expectLastFetchCalledWithBody,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import {
  fetchTrackStats,
  recordTrackEvent,
  saveTrackYoutubeOverride,
} from "./tracks";

describe("recordTrackEvent", () => {
  it("posts a track event body", async () => {
    const body = userTrackRecordBodyFactory.play({
      track_key: "9001:A1",
      track_title: "Opening",
      track_position: "A1",
      instance_id: "9001",
      artist: "Artist",
      release_title: "Album",
      discogs_release_id: 123,
    });
    const ok = apiOkResponseFactory.build();
    mockFetchJsonOnce("post", "/api/tracks/record", ok);

    await expect(recordTrackEvent(body)).resolves.toEqual(ok);

    await expectLastFetchCalledWithBody("/api/tracks/record", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
  });
});

describe("fetchTrackStats", () => {
  it("requests stats for encoded track keys", async () => {
    const payload = userTrackStatsResponseFactory.build({
      stats: { "9001:A1": { play_count: 2, listen_count: 1 } },
    });
    mockFetchJsonOnce("get", "/api/tracks/stats", payload);

    await expect(fetchTrackStats(["9001:A1", "9002:B1"])).resolves.toEqual(
      payload,
    );

    expectLastFetchCalledWith(
      `/api/tracks/stats?keys=${encodeURIComponent("9001:A1,9002:B1")}`,
      {
        method: "GET",
        credentials: "include",
      },
    );
  });
});

describe("saveTrackYoutubeOverride", () => {
  it("patches youtube override fields", async () => {
    const body = userTrackYoutubeOverrideBodyFactory.build({
      track_key: "9001:A1",
      track_title: "Track",
      artist: "Artist",
      release_title: "Album",
    });
    const ok = apiOkResponseFactory.build();
    mockFetchJsonOnce("patch", "/api/tracks/youtube", ok);

    await expect(saveTrackYoutubeOverride(body)).resolves.toEqual(ok);

    await expectLastFetchCalledWithBody("/api/tracks/youtube", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
  });
});
