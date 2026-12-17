import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { PUBLIC_SHARE_CANONICAL_OWNER_USERNAME } from "src/constants/publicShare.constants";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

jest.mock("next/cache", () => ({
  cacheLife: jest.fn(),
  cacheTag: jest.fn(),
}));

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/sentry/reportInfrastructureFailure", () => ({
  reportInfrastructureFailure: jest.fn(),
}));

describe("public-share-canonical-owner.server", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.DATABASE_URL =
      "postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require";
  });

  afterEach(() => {
    delete process.env.DATABASE_URL;
    delete process.env.DATABASE_URL_POOLED;
    delete process.env.DIRECT_URL;
    delete process.env.POSTGRES_URL;
  });

  it("when the owner has a public crate, returns its id as the seed list", async () => {
    const mockUsersFirst = jest.fn(async () => ({ discogsUserId: 42 }));
    const mockCratesFirst = jest.fn(async () => ({
      id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    }));

    dbMock.orm.Users.first = mockUsersFirst as never;
    dbMock.orm.Users.where = jest.fn(() => ({
      select: jest.fn(() => ({
        limit: jest.fn(() => ({
          first: mockUsersFirst,
        })),
      })),
    })) as never;

    dbMock.orm.Crates.where = jest.fn(() => ({
      select: jest.fn(() => ({
        orderBy: jest.fn(() => ({
          limit: jest.fn(() => ({
            first: mockCratesFirst,
          })),
        })),
      })),
    })) as never;

    const { listCanonicalOwnerPublicCrateSeedIds } = await import(
      "src/lib/public-share-canonical-owner.server"
    );

    await expect(listCanonicalOwnerPublicCrateSeedIds()).resolves.toEqual([
      "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    ]);

    expect(dbMock.orm.Users.where).toHaveBeenCalledWith({
      username: PUBLIC_SHARE_CANONICAL_OWNER_USERNAME,
    });
    expect(dbMock.orm.Crates.where).toHaveBeenCalledWith({
      userId: 42,
      private: false,
    });
  });

  it("when the owner has a public playlist, returns its id as the seed list", async () => {
    const mockUsersFirst = jest.fn(async () => ({ discogsUserId: 42 }));
    const mockPlaylistsFirst = jest.fn(async () => ({
      id: "22222222-3333-4444-5555-666666666666",
    }));

    dbMock.orm.Users.where = jest.fn(() => ({
      select: jest.fn(() => ({
        limit: jest.fn(() => ({
          first: mockUsersFirst,
        })),
      })),
    })) as never;

    dbMock.orm.Playlists.where = jest.fn(() => ({
      select: jest.fn(() => ({
        orderBy: jest.fn(() => ({
          limit: jest.fn(() => ({
            first: mockPlaylistsFirst,
          })),
        })),
      })),
    })) as never;

    const { listCanonicalOwnerPublicPlaylistSeedIds } = await import(
      "src/lib/public-share-canonical-owner.server"
    );

    await expect(listCanonicalOwnerPublicPlaylistSeedIds()).resolves.toEqual([
      "22222222-3333-4444-5555-666666666666",
    ]);
  });

  it("when no runtime database URL is configured, returns an empty crate seed list", async () => {
    delete process.env.DATABASE_URL;

    const { listCanonicalOwnerPublicCrateSeedIds } = await import(
      "src/lib/public-share-canonical-owner.server"
    );

    await expect(listCanonicalOwnerPublicCrateSeedIds()).resolves.toEqual([]);
    expect(dbMock.orm.Users.where).not.toHaveBeenCalled();
  });

  it("when the crate lookup throws, returns an empty seed list", async () => {
    dbMock.orm.Users.where = jest.fn(() => ({
      select: jest.fn(() => ({
        limit: jest.fn(() => ({
          first: jest.fn(async () => ({ discogsUserId: 42 })),
        })),
      })),
    })) as never;

    dbMock.orm.Crates.where = jest.fn(() => ({
      select: jest.fn(() => ({
        orderBy: jest.fn(() => ({
          limit: jest.fn(() => ({
            first: jest.fn(async () => {
              throw new Error("connection reset");
            }),
          })),
        })),
      })),
    })) as never;

    const { listCanonicalOwnerPublicCrateSeedIds } = await import(
      "src/lib/public-share-canonical-owner.server"
    );

    await expect(listCanonicalOwnerPublicCrateSeedIds()).resolves.toEqual([]);

    const { reportInfrastructureFailure } = await import(
      "src/lib/sentry/reportInfrastructureFailure"
    );
    expect(reportInfrastructureFailure).toHaveBeenCalled();
  });

  it("when the playlist lookup throws, returns an empty seed list", async () => {
    dbMock.orm.Users.where = jest.fn(() => ({
      select: jest.fn(() => ({
        limit: jest.fn(() => ({
          first: jest.fn(async () => ({ discogsUserId: 42 })),
        })),
      })),
    })) as never;

    dbMock.orm.Playlists.where = jest.fn(() => ({
      select: jest.fn(() => ({
        orderBy: jest.fn(() => ({
          limit: jest.fn(() => ({
            first: jest.fn(async () => {
              throw new Error("connection reset");
            }),
          })),
        })),
      })),
    })) as never;

    const { listCanonicalOwnerPublicPlaylistSeedIds } = await import(
      "src/lib/public-share-canonical-owner.server"
    );

    await expect(listCanonicalOwnerPublicPlaylistSeedIds()).resolves.toEqual(
      [],
    );

    const { reportInfrastructureFailure } = await import(
      "src/lib/sentry/reportInfrastructureFailure"
    );
    expect(reportInfrastructureFailure).toHaveBeenCalled();
  });

  it("when resolving the owner user throws, returns an empty crate seed list", async () => {
    dbMock.orm.Users.where = jest.fn(() => ({
      select: jest.fn(() => ({
        limit: jest.fn(() => ({
          first: jest.fn(async () => {
            throw new Error("connection reset");
          }),
        })),
      })),
    })) as never;

    const { listCanonicalOwnerPublicCrateSeedIds } = await import(
      "src/lib/public-share-canonical-owner.server"
    );

    await expect(listCanonicalOwnerPublicCrateSeedIds()).resolves.toEqual([]);
  });

  it("when the owner is missing, returns an empty seed list", async () => {
    dbMock.orm.Users.where = jest.fn(() => ({
      select: jest.fn(() => ({
        limit: jest.fn(() => ({
          first: jest.fn(async () => null),
        })),
      })),
    })) as never;

    const { listCanonicalOwnerPublicCrateSeedIds } = await import(
      "src/lib/public-share-canonical-owner.server"
    );

    await expect(listCanonicalOwnerPublicCrateSeedIds()).resolves.toEqual([]);
  });
});
