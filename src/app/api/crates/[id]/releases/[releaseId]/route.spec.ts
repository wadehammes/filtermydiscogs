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
import { suppressConsoleError } from "src/tests/utils/suppressConsoleError";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/api-helpers", () => ({
  getVerifiedUserFromRequestWithRateLimit: jest.fn(),
  createErrorResponse: jest.fn((error: unknown) =>
    NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    ),
  ),
  auditDatabaseOperation: jest.fn(),
}));

jest.mock("src/lib/public-share-cache.server", () => ({
  deferPublicCrateShareRevalidationWhenPublic: jest.fn(),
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
  DbModule["orm"]["CrateReleases"]["updateFirst"]
>;
let mockCrateReleasesDelete: jest.MockedFunction<
  DbModule["orm"]["CrateReleases"]["deleteFirst"]
>;
let mockDeferPublicCrateShareRevalidationWhenPublic: jest.MockedFunction<
  PublicShareCacheModule["deferPublicCrateShareRevalidationWhenPublic"]
>;
let mockCreateErrorResponse: jest.MockedFunction<
  ApiHelpersModule["createErrorResponse"]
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
  mockCrateReleasesUpdate = jest.mocked(db.orm.CrateReleases.updateFirst);
  mockCrateReleasesDelete = jest.mocked(db.orm.CrateReleases.deleteFirst);
  mockDeferPublicCrateShareRevalidationWhenPublic = jest.mocked(
    publicShareCache.deferPublicCrateShareRevalidationWhenPublic,
  );
  mockCreateErrorResponse = jest.mocked(apiHelpers.createErrorResponse);
});

const routeParams = Promise.resolve({ id: crateId, releaseId });

const patchRequest = (body: unknown) =>
  new NextRequest(
    `http://localhost/api/crates/${crateId}/releases/${releaseId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    },
  );

const deleteRequest = () =>
  new NextRequest(
    `http://localhost/api/crates/${crateId}/releases/${releaseId}`,
    { method: "DELETE" },
  );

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

    const response = await Patch(patchRequest({ found: true }), {
      params: routeParams,
    });

    expect(response.status).toBe(200);
    expect(mockCrateReleasesUpdate).toHaveBeenCalledWith({
      foundAt: ormTimestamp(new Date(packedAt)),
    });
    await expect(response.json()).resolves.toEqual({
      success: true,
      found_at: packedAt,
    });
    expect(mockAuditDatabaseOperation).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      "CrateRelease",
      "update",
      releaseId,
      { crate_id: crateId, found: true },
    );
    expect(mockGetVerifiedUser).toHaveBeenCalledWith(
      expect.any(NextRequest),
      true,
    );

    jest.useRealTimers();
  });

  it("when found is false, clears foundAt", async () => {
    mockCrateReleasesUpdate.mockResolvedValue(
      crateReleaseFactory.build({ foundAt: null }),
    );

    const response = await Patch(patchRequest({ found: false }), {
      params: routeParams,
    });

    expect(response.status).toBe(200);
    expect(mockCrateReleasesUpdate).toHaveBeenCalledWith({ foundAt: null });
    await expect(response.json()).resolves.toEqual({
      success: true,
      found_at: null,
    });
  });

  it("returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Patch(patchRequest({ found: true }), {
      params: routeParams,
    });

    expect(response.status).toBe(401);
    expect(mockCrateReleasesUpdate).not.toHaveBeenCalled();
  });

  it("returns 400 when request body is not valid JSON", async () => {
    const consoleSpy = suppressConsoleError();
    const response = await Patch(patchRequest("{"), { params: routeParams });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid request body",
    });
    expect(mockCrateReleasesUpdate).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("returns 400 when request body is not an object", async () => {
    const response = await Patch(patchRequest(null), {
      params: routeParams,
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Request body must be an object",
    });
  });

  it("returns 400 when found is not a boolean", async () => {
    const response = await Patch(patchRequest({ found: "yes" }), {
      params: routeParams,
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "found must be a boolean",
    });
  });

  it("returns 404 when crate is not found", async () => {
    mockCratesFirst.mockResolvedValue(null);

    const response = await Patch(patchRequest({ found: true }), {
      params: routeParams,
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Crate not found",
    });
    expect(mockCrateReleasesUpdate).not.toHaveBeenCalled();
  });

  it("returns 404 when release is not in the crate", async () => {
    mockCrateReleasesUpdate.mockResolvedValue(null);

    const response = await Patch(patchRequest({ found: true }), {
      params: routeParams,
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Release not found in crate",
    });
  });

  it("maps unexpected failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("patch failed");
    mockCrateReleasesUpdate.mockRejectedValue(failure);

    const response = await Patch(patchRequest({ found: true }), {
      params: routeParams,
    });

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure);
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });
});

describe("/api/crates/[id]/releases/[releaseId] DELETE", () => {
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
    mockCrateReleasesDelete.mockResolvedValue(crateReleaseFactory.build());
    mockDeferPublicCrateShareRevalidationWhenPublic.mockImplementation(
      () => undefined,
    );
  });

  it("removes the release and defers public share revalidation", async () => {
    const response = await Delete(deleteRequest(), { params: routeParams });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(mockGetVerifiedUser).toHaveBeenCalledWith(
      expect.any(NextRequest),
      true,
    );
    expect(
      mockDeferPublicCrateShareRevalidationWhenPublic,
    ).toHaveBeenCalledWith(crateId, "/api/crates/[id]/releases/[releaseId]");
    expect(mockAuditDatabaseOperation).toHaveBeenCalledWith(
      verifiedUser.user.userId,
      "CrateRelease",
      "delete",
      releaseId,
      { crate_id: crateId },
    );
  });

  it("returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Delete(deleteRequest(), { params: routeParams });

    expect(response.status).toBe(401);
    expect(mockCrateReleasesDelete).not.toHaveBeenCalled();
  });

  it("returns 404 when crate is not found", async () => {
    mockCratesFirst.mockResolvedValue(null);

    const response = await Delete(deleteRequest(), { params: routeParams });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Crate not found",
    });
    expect(mockCrateReleasesDelete).not.toHaveBeenCalled();
  });

  it("returns 404 when release is not in the crate", async () => {
    mockCrateReleasesDelete.mockResolvedValue(null);

    const response = await Delete(deleteRequest(), { params: routeParams });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Release not found in crate",
    });
    expect(
      mockDeferPublicCrateShareRevalidationWhenPublic,
    ).not.toHaveBeenCalled();
  });

  it("maps unexpected failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("delete failed");
    mockCrateReleasesDelete.mockRejectedValue(failure);

    const response = await Delete(deleteRequest(), { params: routeParams });

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure);
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });
});
