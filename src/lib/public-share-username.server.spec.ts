import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type DbModule = typeof import("src/lib/db");

let resolvePublicShareUsername: typeof import("src/lib/public-share-username.server")["resolvePublicShareUsername"];
let mockUsersFirst: jest.MockedFunction<DbModule["orm"]["Users"]["first"]>;

const OWNER_ID = 42;

describe("resolvePublicShareUsername", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    const [module, db] = await Promise.all([
      import("src/lib/public-share-username.server"),
      import("src/lib/db"),
    ]);
    resolvePublicShareUsername = module.resolvePublicShareUsername;
    mockUsersFirst = jest.mocked(db.orm.Users.first);
  });

  it("returns trimmed stored username when set on the share row", async () => {
    await expect(
      resolvePublicShareUsername(OWNER_ID, "  crate-digger  "),
    ).resolves.toBe("crate-digger");
    expect(mockUsersFirst).not.toHaveBeenCalled();
  });

  it("when stored username is empty, loads the owner user row", async () => {
    mockUsersFirst.mockResolvedValue({
      username: "playlist-owner",
    } as Awaited<ReturnType<typeof mockUsersFirst>>);

    await expect(resolvePublicShareUsername(OWNER_ID, null)).resolves.toBe(
      "playlist-owner",
    );
    expect(dbMock.orm.Users.where).toHaveBeenCalledWith({
      discogsUserId: OWNER_ID,
    });
  });

  it("returns null when neither stored nor owner username is available", async () => {
    mockUsersFirst.mockResolvedValue(null);

    await expect(resolvePublicShareUsername(OWNER_ID, "")).resolves.toBeNull();
  });
});
