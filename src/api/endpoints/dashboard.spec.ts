import { describe, expect, it } from "@jest/globals";
import { adminStatsTopUserFactory } from "src/tests/factories/AdminStatsTopUser.factory";
import {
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
    const releases = [{ releaseId: 1, crateCount: 3 }];
    mockFetchJsonOnce("get", "/api/dashboard/most-crated", { releases });

    await expect(fetchMostCratedReleases(5)).resolves.toEqual(releases);
  });

  it("throws when the response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/dashboard/most-crated", 500, {
      error: "Server error",
    });

    await expect(fetchMostCratedReleases()).rejects.toThrow("Server error");
  });
});

describe("fetchTopUserTracks", () => {
  it("returns top tracks payload", async () => {
    const body = {
      byPlays: [adminStatsTopUserFactory.build()],
      byListens: [],
    };
    mockFetchJsonOnce("get", "/api/dashboard/top-tracks", body);

    await expect(fetchTopUserTracks(10)).resolves.toEqual(body);
  });

  it("throws when the response is not ok", async () => {
    mockFetchErrorOnce("get", "/api/dashboard/top-tracks", 503);

    await expect(fetchTopUserTracks()).rejects.toThrow(
      "Failed to fetch top tracks",
    );
  });
});

describe("fetchAdminStats", () => {
  it("returns admin stats", async () => {
    const stats = { users: { total: 1 } };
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
    const lookup = { user: { username: "djwade" } };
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
    const pending = { users: [] };
    mockFetchJsonOnce("get", "/api/admin/welcome-email/pending", pending);

    await expect(fetchAdminWelcomeEmailPending()).resolves.toEqual(pending);
  });

  it("throws forbidden for non-admin", async () => {
    mockFetchErrorOnce("get", "/api/admin/welcome-email/pending", 403);

    await expect(fetchAdminWelcomeEmailPending()).rejects.toThrow(
      "Forbidden: Admin access required",
    );
  });
});

describe("sendAdminWelcomeEmail", () => {
  it("posts welcome email send", async () => {
    const result = { sent: true };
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
