import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let mockQueryRawRows: jest.MockedFunction<DbModule["queryRawRows"]>;
let fetchAdminAccountPreferencesStats: typeof import("src/lib/admin-stats.server")["fetchAdminAccountPreferencesStats"];

beforeEach(async () => {
  jest.clearAllMocks();
  const db = await import("src/lib/db");
  mockQueryRawRows = jest.mocked(db.queryRawRows);
  ({ fetchAdminAccountPreferencesStats } = await import(
    "src/lib/admin-stats.server"
  ));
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
