import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { ormTimestamp } from "src/lib/db";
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
let Patch: RouteModule["PATCH"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockAuditDatabaseOperation: jest.MockedFunction<
  ApiHelpersModule["auditDatabaseOperation"]
>;
let mockCratesFirst: jest.MockedFunction<DbModule["orm"]["Crates"]["first"]>;
let mockCrateReleasesUpdate: jest.MockedFunction<
  DbModule["orm"]["CrateReleases"]["update"]
>;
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
  Patch = routeModule.PATCH;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockAuditDatabaseOperation = jest.mocked(apiHelpers.auditDatabaseOperation);
  mockCratesFirst = jest.mocked(db.orm.Crates.first);
  mockCrateReleasesUpdate = jest.mocked(db.orm.CrateReleases.update);
  mockCrateReleasesDelete = jest.mocked(db.orm.CrateReleases.delete);
  mockRevalidatePublicCrateShareWhenPublic = jest.mocked(
    publicShareCache.revalidatePublicCrateShareWhenPublic,
  );
});

describe("/api/crates/[id]/releases/[releaseId] PATCH", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      const headers = new Headers(init?.headers);

      return {
        status: init?.status ?? 200,
        headers,
        json: async () => body,
      } as NextResponse;
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockCratesFirst.mockResolvedValue(
      crateIdRowFactory.build({ id: crateId }) as Awaited<
        ReturnType<typeof mockCratesFirst>
      >,
    );
  });

  it("when found is true, persists foundAt as an ORM timestamp string", async () => {
    const packedAt = "2026-12-05T18:17:37.000Z";
    jest.useFakeTimers();
    jest.setSystemTime(new Date(packedAt));

    mockCrateReleasesUpdate.mockResolvedValue(
      crateReleaseFactory.build({
        foundAt: ormTimestamp(new Date(packedAt)),
      }),
    );

    const request = new NextRequest(
      `http://localhost/api/crates/${crateId}/releases/${releaseId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ found: true }),
      },
    );

    const response = await Patch(request, {
      params: Promise.resolve({ id: crateId, releaseId }),
    });

    expect(response.status).toBe(200);
    expect(mockCrateReleasesUpdate).toHaveBeenCalledWith({
      foundAt: ormTimestamp(new Date(packedAt)),
    });
    await expect(response.json()).resolves.toEqual({
      success: true,
      found_at: packedAt,
    });
    expect(mockAuditDatabaseOperation).toHaveBeenCalled();

    jest.useRealTimers();
  });

  it("when found is false, clears foundAt", async () => {
    mockCrateReleasesUpdate.mockResolvedValue(
      crateReleaseFactory.build({ foundAt: null }),
    );

    const request = new NextRequest(
      `http://localhost/api/crates/${crateId}/releases/${releaseId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ found: false }),
      },
    );

    const response = await Patch(request, {
      params: Promise.resolve({ id: crateId, releaseId }),
    });

    expect(response.status).toBe(200);
    expect(mockCrateReleasesUpdate).toHaveBeenCalledWith({ foundAt: null });
    await expect(response.json()).resolves.toEqual({
      success: true,
      found_at: null,
    });
  });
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
