import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fetchAdminUserTrackStatsResultFactory } from "src/tests/factories/FetchAdminUserTrackStatsResult.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let fetchAdminUserTrackStats: typeof import("src/lib/admin-user-track-stats.server")["fetchAdminUserTrackStats"];
let mockQueryRawRows: jest.MockedFunction<DbModule["queryRawRows"]>;

const sevenDaysAgo = new Date("2026-10-12T00:00:00.000Z");
const thirtyDaysAgo = new Date("2026-09-19T00:00:00.000Z");

beforeEach(async () => {
  jest.clearAllMocks();

  const [module, db] = await Promise.all([
    import("src/lib/admin-user-track-stats.server"),
    import("src/lib/db"),
  ]);

  fetchAdminUserTrackStats = module.fetchAdminUserTrackStats;
  mockQueryRawRows = jest.mocked(db.queryRawRows);
});

describe("fetchAdminUserTrackStats", () => {
  it("maps overview, activity, growth, and leaderboard SQL rows", async () => {
    const { queryRawResponses, result } =
      fetchAdminUserTrackStatsResultFactory.mappingFixture();

    for (const response of queryRawResponses) {
      mockQueryRawRows.mockResolvedValueOnce(response);
    }

    await expect(
      fetchAdminUserTrackStats({ sevenDaysAgo, thirtyDaysAgo }),
    ).resolves.toEqual(result);

    expect(mockQueryRawRows).toHaveBeenCalledTimes(6);
  });
});
