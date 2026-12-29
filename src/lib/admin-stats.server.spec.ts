import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let mockQueryRawRows: jest.MockedFunction<DbModule["queryRawRows"]>;
let mockCountRows: jest.MockedFunction<DbModule["countRows"]>;
let fetchAdminAccountContactStats: typeof import("src/lib/admin-stats.server")["fetchAdminAccountContactStats"];
let fetchAdminAccountPreferencesStats: typeof import("src/lib/admin-stats.server")["fetchAdminAccountPreferencesStats"];
let fetchAdminEngagementStats: typeof import("src/lib/admin-stats.server")["fetchAdminEngagementStats"];

beforeEach(async () => {
  jest.clearAllMocks();
  const db = await import("src/lib/db");
  mockQueryRawRows = jest.mocked(db.queryRawRows);
  mockCountRows = jest.mocked(db.countRows);
  ({
    fetchAdminAccountContactStats,
    fetchAdminAccountPreferencesStats,
    fetchAdminEngagementStats,
  } = await import("src/lib/admin-stats.server"));
});

describe("fetchAdminAccountContactStats", () => {
  it("when overview row is present, maps email and marketing counts", async () => {
    mockQueryRawRows.mockResolvedValueOnce([
      {
        users_with_email: 12,
        marketing_opt_in: 4,
        welcome_email_sent: 9,
      },
    ]);

    await expect(fetchAdminAccountContactStats()).resolves.toEqual({
      usersWithEmail: 12,
      marketingOptInEnabled: 4,
      welcomeEmailSent: 9,
    });
  });

  it("when overview row is missing, returns zeroed contact stats", async () => {
    mockQueryRawRows.mockResolvedValueOnce([]);

    await expect(fetchAdminAccountContactStats()).resolves.toEqual({
      usersWithEmail: 0,
      marketingOptInEnabled: 0,
      welcomeEmailSent: 0,
    });
  });
});

describe("fetchAdminEngagementStats", () => {
  it("when activity queries resolve, maps windows and signup funnel averages", async () => {
    const sevenDaysAgo = new Date("2026-01-01T00:00:00.000Z");
    const thirtyDaysAgo = new Date("2025-12-01T00:00:00.000Z");
    const ninetyDaysAgo = new Date("2025-10-01T00:00:00.000Z");

    const countRowResults = [11, 22, 5, 6, 7, 20, 2];
    let countRowCall = 0;
    mockCountRows.mockImplementation(async () => {
      const value = countRowResults[countRowCall] ?? 0;
      countRowCall += 1;
      return value;
    });

    const queryRawResults = [
      [{ count: 9 }],
      [{ count: 10 }],
      [
        {
          date: "2026-01-01",
          count_7d: 1,
          count_30d: 2,
          count_90d: 3,
        },
      ],
    ] as const;
    let queryRawCall = 0;
    mockQueryRawRows.mockImplementation((async () => {
      const rows = queryRawResults[queryRawCall] ?? [];
      queryRawCall += 1;
      return [...rows];
    }) as DbModule["queryRawRows"]);

    await expect(
      fetchAdminEngagementStats({
        sevenDaysAgo,
        thirtyDaysAgo,
        ninetyDaysAgo,
        totalCrates: 40,
        totalReleases: 200,
      }),
    ).resolves.toEqual({
      seenUsers: { last7Days: 11, last30Days: 22 },
      activeUsers: { last7Days: 9, last30Days: 10 },
      returningUsers: { last7Days: 5, last30Days: 6 },
      returningUsersTimeSeries: {
        last7Days: [{ date: "2026-01-01", count: 1 }],
        last30Days: [{ date: "2026-01-01", count: 2 }],
        last90Days: [{ date: "2026-01-01", count: 3 }],
      },
      signupFunnel: { usersWithNoCrates: 7, usersWithCrates: 20 },
      averages: { cratesPerUser: 2, releasesPerCrate: 5 },
      staleAccounts: 2,
    });
  });
});

describe("fetchAdminAccountPreferencesStats", () => {
  it("when query rows return counts, maps persist filters and theme breakdown", async () => {
    mockQueryRawRows
      .mockResolvedValueOnce([{ count: 8 }])
      .mockResolvedValueOnce([
        { status: "enabled", count: 3 },
        { status: "disabled", count: 2 },
      ])
      .mockResolvedValueOnce([{ count: 5 }])
      .mockResolvedValueOnce([{ count: 6 }])
      .mockResolvedValueOnce([{ key: "dark", count: 5 }])
      .mockResolvedValueOnce([{ key: "card", count: 6 }])
      .mockResolvedValueOnce([{ key: "crates", count: 10 }])
      .mockResolvedValueOnce([
        { users_with_saved_views: 4, total_saved_views: 9 },
      ])
      .mockResolvedValueOnce([{ key: "1", count: 3 }]);

    await expect(fetchAdminAccountPreferencesStats()).resolves.toEqual({
      persistFiltersEnabled: 8,
      analyticsConsent: expect.objectContaining({
        enabled: 3,
        disabled: 2,
      }),
      autoPlayOnQueueAddEnabled: 5,
      extendQueueWithSimilarReleasesEnabled: 6,
      themes: [{ key: "dark", count: 5 }],
      defaultViews: [{ key: "card", count: 6 }],
      defaultSidePanels: [{ key: "crates", count: 10 }],
      savedViews: {
        usersWithSavedViews: 4,
        totalSavedViews: 9,
        countBreakdown: expect.any(Array),
      },
    });
  });
});
