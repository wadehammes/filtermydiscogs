import { describe, expect, it } from "@jest/globals";
import { youtubeOembedResponseFactory } from "src/tests/factories/YoutubeOembedResponse.factory";
import {
  expectLastFetchCalledWith,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { fetchYoutubeOembed } from "./youtube";

describe("fetchYoutubeOembed", () => {
  it("fetches oembed metadata for a video id", async () => {
    const videoId = "dQw4w9WgXcQ";
    const payload = youtubeOembedResponseFactory.rickRoll();
    mockFetchJsonOnce("get", "/api/youtube/oembed", payload);

    await expect(fetchYoutubeOembed(videoId)).resolves.toEqual(payload);

    expectLastFetchCalledWith(
      `/api/youtube/oembed?video_id=${encodeURIComponent(videoId)}`,
      {
        method: "GET",
        credentials: "include",
      },
    );
  });

  it("throws when the response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/youtube/oembed", 404);

    await expect(fetchYoutubeOembed("missing")).rejects.toThrow(
      "HTTP error! status: 404",
    );
  });
});
