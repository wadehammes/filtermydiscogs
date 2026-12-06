import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let mockQueryRawRows: jest.MockedFunction<DbModule["queryRawRows"]>;
let getAdminUserLookup: typeof import("src/lib/admin-user-lookup.server")["getAdminUserLookup"];

beforeEach(async () => {
  jest.clearAllMocks();
  const db = await import("src/lib/db");
  mockQueryRawRows = jest.mocked(db.queryRawRows);
  ({ getAdminUserLookup } = await import("src/lib/admin-user-lookup.server"));
});

describe("getAdminUserLookup", () => {
  it("when username is blank, returns null without querying", async () => {
    const result = await getAdminUserLookup("   ");

    expect(result).toBeNull();
    expect(mockQueryRawRows).not.toHaveBeenCalled();
  });

  it("when no user row matches, returns null", async () => {
    mockQueryRawRows.mockResolvedValueOnce([]);

    const result = await getAdminUserLookup("nobody");

    expect(result).toBeNull();
  });
});
