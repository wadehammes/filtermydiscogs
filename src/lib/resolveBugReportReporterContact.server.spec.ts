import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;
let resolveBugReportReporterContact: typeof import("src/lib/resolveBugReportReporterContact.server").resolveBugReportReporterContact;

beforeAll(async () => {
  const db = await import("src/lib/db");
  mockUsersFirst = jest.mocked(db.orm.Users.first);
  ({ resolveBugReportReporterContact } = await import(
    "src/lib/resolveBugReportReporterContact.server"
  ));
});

describe("resolveBugReportReporterContact", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("uses the stored account email when the submitted email matches", async () => {
    mockUsersFirst.mockResolvedValue({
      email: "wax@example.com",
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(
      resolveBugReportReporterContact({
        discogsUserId: 42,
        submittedEmail: "  Wax@Example.com ",
        submittedName: " Wade ",
      }),
    ).resolves.toEqual({
      reporterEmail: "wax@example.com",
      reporterName: "Wade",
    });
  });

  it("drops receipt and reply email when the submitted address does not match the account", async () => {
    mockUsersFirst.mockResolvedValue({
      email: "wax@example.com",
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(
      resolveBugReportReporterContact({
        discogsUserId: 42,
        submittedEmail: "victim@example.com",
        submittedName: "Wade",
      }),
    ).resolves.toEqual({
      reporterName: "Wade",
    });
  });
});
