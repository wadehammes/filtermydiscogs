import { describe, expect, it } from "@jest/globals";
import { adminStatsFactory } from "src/tests/factories/AdminStats.factory";
import { adminUserLookupStatsFactory } from "src/tests/factories/AdminUserLookupStats.factory";
import { adminWelcomeEmailPendingResponseFactory } from "src/tests/factories/AdminWelcomeEmailPendingResponse.factory";
import { adminWelcomeEmailSendResponseFactory } from "src/tests/factories/AdminWelcomeEmailSendResponse.factory";
import { emptyJsonResponseFactory } from "src/tests/factories/EmptyJsonResponse.factory";
import { mostCratedReleaseFactory } from "src/tests/factories/MostCratedRelease.factory";
import { mostCratedReleasesApiResponseFactory } from "src/tests/factories/MostCratedReleasesApiResponse.factory";
import { topUserTracksResponseFactory } from "src/tests/factories/TopUserTracksResponse.factory";
import {
  expectLastFetchCalledWith,
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import {
  fetchAdminStats,
  fetchAdminUserLookup,
  fetchAdminWelcomeEmailPending,
  fetchMostCratedReleases,
  fetchTopUserTracks,
  sendAdminWelcomeEmail,
} from "./dashboard";

describe("fetchMostCratedReleases", () => {
  it("returns releases from the API", async () => {
    const release = mostCratedReleaseFactory.build({ crate_count: 3 });
    const payload = mostCratedReleasesApiResponseFactory.build({
      releases: [release],
    });
    mockFetchJsonOnce("get", "/api/dashboard/most-crated", payload);

    await expect(fetchMostCratedReleases(5)).resolves.toEqual(payload.releases);
    expectLastFetchCalledWith("/api/dashboard/most-crated?limit=5", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
  });

  it("surfaces the API error field when most-crated fails", async () => {
    mockFetchErrorOnce("get", "/api/dashboard/most-crated", 503, {
      error: "Dashboard cache cold",
    });

    await expect(fetchMostCratedReleases()).rejects.toThrow(
      "Dashboard cache cold",
    );
  });

  it("falls back to statusText when the error body has no error field", async () => {
    mockFetchErrorOnce("get", "/api/dashboard/most-crated", 503);

    await expect(fetchMostCratedReleases()).rejects.toThrow(
      /^Failed to fetch most crated releases: /,
    );
  });

  it("returns an empty list when the releases field is missing", async () => {
    mockFetchJsonOnce(
      "get",
      "/api/dashboard/most-crated",
      emptyJsonResponseFactory.build(),
    );

    await expect(fetchMostCratedReleases()).resolves.toEqual([]);
  });
});

describe("fetchTopUserTracks", () => {
  it("returns top tracks payload", async () => {
    const body = topUserTracksResponseFactory.build({
      most_listened: [],
    });
    mockFetchJsonOnce("get", "/api/dashboard/top-tracks", body);

    await expect(fetchTopUserTracks(10)).resolves.toEqual(body);
    expectLastFetchCalledWith("/api/dashboard/top-tracks?limit=10", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    });
  });
});

describe("fetchAdminStats", () => {
  it("returns admin stats", async () => {
    const stats = adminStatsFactory.build();
    mockFetchJsonOnce("get", "/api/admin/stats", stats);

    await expect(fetchAdminStats()).resolves.toEqual(stats);
  });

  it("throws forbidden when admin access is required", async () => {
    mockFetchErrorOnce("get", "/api/admin/stats", 403);

    await expect(fetchAdminStats()).rejects.toThrow(
      "Forbidden: Admin access required",
    );
  });

  it("throws unauthorized when not logged in", async () => {
    mockFetchErrorOnce("get", "/api/admin/stats", 401);

    await expect(fetchAdminStats()).rejects.toThrow(
      "Unauthorized: Please log in",
    );
  });
});

describe("fetchAdminUserLookup", () => {
  it("returns user lookup stats", async () => {
    const lookup = adminUserLookupStatsFactory.forUsername("djwade");
    mockFetchJsonOnce("get", "/api/admin/users/djwade", lookup);

    await expect(fetchAdminUserLookup("djwade")).resolves.toEqual(lookup);
  });

  it("encodes the username in the admin lookup path", async () => {
    const lookup = adminUserLookupStatsFactory.forUsername("dj/wade");
    mockFetchJsonOnce("get", "/api/admin/users/dj%2Fwade", lookup);

    await fetchAdminUserLookup("dj/wade");

    expectLastFetchCalledWith("/api/admin/users/dj%2Fwade", {
      method: "GET",
      credentials: "include",
      headers: {
        "Cache-Control": "no-cache",
      },
    });
  });

  it("throws when user is not found", async () => {
    mockFetchErrorOnce("get", "/api/admin/users/missing", 404);

    await expect(fetchAdminUserLookup("missing")).rejects.toThrow(
      "User not found",
    );
  });

  it("throws invalid username on 400", async () => {
    mockFetchErrorOnce("get", "/api/admin/users/%20", 400, {
      error: "Username required",
    });

    await expect(fetchAdminUserLookup(" ")).rejects.toThrow(
      "Username required",
    );
  });
});

describe("fetchAdminWelcomeEmailPending", () => {
  it("returns the pending welcome email queue", async () => {
    const pending = adminWelcomeEmailPendingResponseFactory.empty();
    mockFetchJsonOnce("get", "/api/admin/welcome-email/pending", pending);

    await expect(fetchAdminWelcomeEmailPending()).resolves.toEqual(pending);
  });
});

describe("sendAdminWelcomeEmail", () => {
  it("posts welcome email send", async () => {
    const result = adminWelcomeEmailSendResponseFactory.forUserId(42);
    mockFetchJsonOnce("post", "/api/admin/welcome-email/send", result);

    await expect(sendAdminWelcomeEmail(42)).resolves.toEqual(result);
  });

  it("throws API error message when send fails", async () => {
    mockFetchErrorOnce("post", "/api/admin/welcome-email/send", 422, {
      error: "Already sent",
    });

    await expect(sendAdminWelcomeEmail(42)).rejects.toThrow("Already sent");
  });
});
