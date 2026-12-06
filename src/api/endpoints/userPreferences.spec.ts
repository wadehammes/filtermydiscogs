import { describe, expect, it } from "@jest/globals";
import { userPreferencesFactory } from "src/tests/factories/UserPreferences.factory";
import {
  expectLastFetchCalledWith,
  expectLastFetchCalledWithBody,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import { fetchUserPreferences, updateUserPreferences } from "./userPreferences";

describe("fetchUserPreferences", () => {
  it("returns preferences from the user preferences route", async () => {
    const response = userPreferencesFactory.defaultsApiResponse();
    mockFetchJsonOnce("get", "/api/user/preferences", response);

    await expect(fetchUserPreferences()).resolves.toEqual(response);

    expectLastFetchCalledWith("/api/user/preferences", {
      method: "GET",
      credentials: "include",
    });
  });

  it("throws when the response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/user/preferences", 500);

    await expect(fetchUserPreferences()).rejects.toThrow(
      "HTTP error! status: 500",
    );
  });
});

describe("updateUserPreferences", () => {
  it("patches preference fields", async () => {
    const patch = { extendQueueWithSimilarReleases: true };
    const response =
      userPreferencesFactory.extendSimilarQueueDefaultsApiResponse();
    mockFetchJsonOnce("patch", "/api/user/preferences", response);

    await expect(updateUserPreferences(patch)).resolves.toEqual(response);

    await expectLastFetchCalledWithBody("/api/user/preferences", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(patch),
    });
  });

  it("throws when the response is not ok", async () => {
    mockFetchErrorOnce("patch", "/api/user/preferences", 400);

    await expect(
      updateUserPreferences({ extendQueueWithSimilarReleases: false }),
    ).rejects.toThrow("HTTP error! status: 400");
  });
});
