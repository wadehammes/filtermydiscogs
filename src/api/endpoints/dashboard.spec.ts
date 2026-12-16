import { describe, expect, it } from "@jest/globals";
import { adminPulseFactory } from "src/tests/factories/AdminPulse.factory";
import { adminStatsFactory } from "src/tests/factories/AdminStats.factory";
import { adminUserLookupStatsFactory } from "src/tests/factories/AdminUserLookupStats.factory";
import { adminWelcomeEmailPendingResponseFactory } from "src/tests/factories/AdminWelcomeEmailPendingResponse.factory";
import { adminWelcomeEmailSendResponseFactory } from "src/tests/factories/AdminWelcomeEmailSendResponse.factory";
import { mostCratedReleaseFactory } from "src/tests/factories/MostCratedRelease.factory";
import { mostCratedReleasesApiResponseFactory } from "src/tests/factories/MostCratedReleasesApiResponse.factory";
import { topUserTracksResponseFactory } from "src/tests/factories/TopUserTracksResponse.factory";
import {
  mockFetchErrorOnce,
  mockFetchJsonOnce,
} from "src/tests/msw/mswFetchTestHelpers";
import {
  fetchAdminPulse,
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
  });
});

describe("fetchTopUserTracks", () => {
  it("returns top tracks payload", async () => {
    const body = topUserTracksResponseFactory.build({
      most_listened: [],
    });
    mockFetchJsonOnce("get", "/api/dashboard/top-tracks", body);

    await expect(fetchTopUserTracks(10)).resolves.toEqual(body);
  });
});

describe("fetchAdminPulse", () => {
  it("returns admin pulse", async () => {
    const pulse = adminPulseFactory.build();
    mockFetchJsonOnce("get", "/api/admin/pulse", pulse);

    await expect(fetchAdminPulse()).resolves.toEqual(pulse);
  });

  it("throws forbidden when admin access is required", async () => {
    mockFetchErrorOnce("get", "/api/admin/pulse", 403);

    await expect(fetchAdminPulse()).rejects.toThrow(
      "Forbidden: Admin access required",
    );
  });

  it("throws unauthorized when not logged in", async () => {
    mockFetchErrorOnce("get", "/api/admin/pulse", 401);

    await expect(fetchAdminPulse()).rejects.toThrow(
      "Unauthorized: Please log in",
    );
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
