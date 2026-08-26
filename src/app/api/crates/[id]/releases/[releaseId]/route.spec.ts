import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest } from "next/server";
import { crateIdRowFactory } from "src/tests/factories/CrateQueryPrisma.factory";
import { crateReleaseFactory } from "src/tests/factories/CrateRelease.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/api-helpers");

jest.mock("src/lib/public-share-cache.server", () => ({
  revalidatePublicCrateShareWhenPublic: jest.fn(),
}));

type RouteModule =
  typeof import("src/app/api/crates/[id]/releases/[releaseId]/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type PublicShareCacheModule =
  typeof import("src/lib/public-share-cache.server");
type DbModule = typeof import("src/lib/db");

let Delete: RouteModule["DELETE"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockCratesFirst: jest.MockedFunction<DbModule["orm"]["Crates"]["first"]>;
let mockCrateReleasesDelete: jest.MockedFunction<
  DbModule["orm"]["CrateReleases"]["delete"]
>;
let mockRevalidatePublicCrateShareWhenPublic: jest.MockedFunction<
  PublicShareCacheModule["revalidatePublicCrateShareWhenPublic"]
>;

const crateId = "ab65c378-fab9-42c0-96bb-c308d413cbbb";
const releaseId = "release-instance-1";
const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
});

beforeAll(async () => {
  const [routeModule, apiHelpers, db, publicShareCache] = await Promise.all([
    import("src/app/api/crates/[id]/releases/[releaseId]/route"),
    import("src/lib/api-helpers"),
    import("src/lib/db"),
    import("src/lib/public-share-cache.server"),
  ]);

  Delete = routeModule.DELETE;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockCratesFirst = jest.mocked(db.orm.Crates.first);
  mockCrateReleasesDelete = jest.mocked(db.orm.CrateReleases.delete);
  mockRevalidatePublicCrateShareWhenPublic = jest.mocked(
    publicShareCache.revalidatePublicCrateShareWhenPublic,
  );
});

describe("/api/crates/[id]/releases/[releaseId] DELETE", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockCratesFirst.mockResolvedValue(
      crateIdRowFactory.build({ id: crateId }) as Awaited<
        ReturnType<typeof mockCratesFirst>
      >,
    );
    mockCrateReleasesDelete.mockResolvedValue(crateReleaseFactory.build());
    mockRevalidatePublicCrateShareWhenPublic.mockResolvedValue(undefined);
  });

  it("revalidates the public share when a release is removed", async () => {
    const request = new NextRequest(
      `http://localhost/api/crates/${crateId}/releases/${releaseId}`,
      { method: "DELETE" },
    );

    const response = await Delete(request, {
      params: Promise.resolve({ id: crateId, releaseId }),
    });

    expect(response.status).toBe(200);
    expect(mockRevalidatePublicCrateShareWhenPublic).toHaveBeenCalled();
  });
});
