import { describe, expect, it } from "@jest/globals";
import { buildVersionResponseFactory } from "src/tests/factories/BuildVersionResponse.factory";
import {
  expectLastFetchCalledWith,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { fetchBuildVersion } from "./buildVersion";

describe("fetchBuildVersion", () => {
  it("returns the current build version", async () => {
    const response = buildVersionResponseFactory.build({ version: "abc123" });
    mockFetchJsonOnce("get", "/api/build-version", response);

    await expect(fetchBuildVersion()).resolves.toEqual(response);

    expectLastFetchCalledWith("/api/build-version", {
      cache: "no-store",
    });
  });

  it("throws when the response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/build-version", 500);

    await expect(fetchBuildVersion()).rejects.toThrow(
      "HTTP error! status: 500",
    );
  });

  it("throws when the version field is missing", async () => {
    mockFetchJsonOnce("get", "/api/build-version", {});

    await expect(fetchBuildVersion()).rejects.toThrow(
      "Invalid build version response",
    );
  });
});
