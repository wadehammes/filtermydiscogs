import { describe, expect, it } from "@jest/globals";
import { discogsReleaseBatchRequestBodyFactory } from "src/tests/factories/DiscogsReleaseBatchRequestBody.factory";
import { discogsReleaseBatchResponseFactory } from "src/tests/factories/DiscogsReleaseBatchResponse.factory";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsSearchResponseFactory } from "src/tests/factories/DiscogsSearchResponse.factory";
import { emptyJsonResponseFactory } from "src/tests/factories/EmptyJsonResponse.factory";
import {
  expectLastFetchCalledWith,
  expectLastFetchCalledWithBody,
  getLastFetchUrl,
  jsonRoundTrip,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
  mockFetchNetworkErrorOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import {
  fetchDiscogsRelease,
  fetchDiscogsReleaseBatch,
  fetchDiscogsSearch,
} from "./release";

describe("fetchDiscogsRelease", () => {
  it("fetches release successfully", async () => {
    const mockRelease = discogsReleaseJsonFactory.forReleaseId(123, {
      title: "Test Release",
    });
    mockFetchJsonOnce("get", "/api/release/123", mockRelease);

    const result = await fetchDiscogsRelease("123");

    expect(result).toEqual(jsonRoundTrip(mockRelease));
    expectLastFetchCalledWith("/api/release/123", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
  });

  it("requests consumer-backed release detail for public share surfaces", async () => {
    mockFetchJsonOnce(
      "get",
      "/api/release/123",
      discogsReleaseJsonFactory.forReleaseId(123),
    );

    await fetchDiscogsRelease("123", { publicShare: true });

    expectLastFetchCalledWith("/api/release/123?publicShare=1", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
  });

  it("bypasses the HTTP cache when bypassCache is true", async () => {
    mockFetchJsonOnce(
      "get",
      "/api/release/123",
      discogsReleaseJsonFactory.forReleaseId(123),
    );

    await fetchDiscogsRelease("123", { bypassCache: true });

    expectLastFetchCalledWith("/api/release/123?fresh=1", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      cache: "no-store",
    });
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/release/123", 404);

    await expect(fetchDiscogsRelease("123")).rejects.toThrow(
      "HTTP error! status: 404",
    );
  });

  it("throws error on network failure", async () => {
    mockFetchNetworkErrorOnce("get", "/api/release/123");

    await expect(fetchDiscogsRelease("123")).rejects.toThrow(
      "HTTP error! status: 500",
    );
  });
});

describe("fetchDiscogsReleaseBatch", () => {
  it("returns the releases map from the batch response", async () => {
    const batchPayload = discogsReleaseBatchResponseFactory.forReleaseIds([
      "42",
    ]);
    const release = batchPayload.releases["42"];
    if (release === undefined) {
      throw new Error("Expected batch factory to include release 42");
    }
    mockFetchJsonOnce("post", "/api/release/batch", batchPayload);
    const batchRequest = discogsReleaseBatchRequestBodyFactory.build({
      ids: ["42"],
    });

    await expect(fetchDiscogsReleaseBatch(batchRequest.ids)).resolves.toEqual({
      "42": jsonRoundTrip(release),
    });

    await expectLastFetchCalledWithBody("/api/release/batch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(batchRequest),
    });
  });

  it("returns an empty map when the batch response omits releases", async () => {
    mockFetchJsonOnce(
      "post",
      "/api/release/batch",
      emptyJsonResponseFactory.build(),
    );

    await expect(fetchDiscogsReleaseBatch(["99"])).resolves.toEqual({});
  });
});

describe("fetchDiscogsSearch", () => {
  it("fetches search results successfully with all parameters", async () => {
    const mockSearch = discogsSearchResponseFactory.build();
    mockFetchJsonOnce("get", "/api/search", mockSearch);

    const result = await fetchDiscogsSearch(
      "test query",
      2,
      50,
      "release",
      "LP",
      "2020",
      "Rock",
      "Electronic",
    );

    expect(result).toEqual(jsonRoundTrip(mockSearch));
    expect(getLastFetchUrl()).toContain("q=test");
  });

  it("uses default parameters when not provided", async () => {
    const mockSearch = discogsSearchResponseFactory.build();
    mockFetchJsonOnce("get", "/api/search", mockSearch);

    await fetchDiscogsSearch("test");

    expect(getLastFetchUrl()).toContain("page=1&per_page=100&type=release");
  });

  it("includes optional parameters when provided", async () => {
    const mockSearch = discogsSearchResponseFactory.build();
    mockFetchJsonOnce("get", "/api/search", mockSearch);

    await fetchDiscogsSearch(
      "test",
      1,
      100,
      "release",
      "LP",
      "2020",
      "Rock",
      "Shoegaze",
    );

    const callUrl = getLastFetchUrl();
    expect(callUrl).toContain("format=LP");
    expect(callUrl).toContain("year=2020");
    expect(callUrl).toContain("genre=Rock");
    expect(callUrl).toContain("style=Shoegaze");
  });

  it("throws error when response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/search", 400);

    await expect(fetchDiscogsSearch("test")).rejects.toThrow(
      "HTTP error! status: 400",
    );
  });
});
