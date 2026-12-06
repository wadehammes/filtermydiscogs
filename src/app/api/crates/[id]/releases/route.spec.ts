import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";
import { suppressConsoleError } from "src/tests/utils/suppressConsoleError";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/crate-layout.server", () => ({
  getPrependCrateLayoutSortOrderForCrate: jest.fn(async () => 1000),
}));

jest.mock("src/lib/release-data-validation", () => ({
  validateReleaseDataForStorage: jest.fn(),
}));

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

type RouteModule = typeof import("src/app/api/crates/[id]/releases/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type CrateLayoutModule = typeof import("src/lib/crate-layout.server");
type ReleaseValidationModule = typeof import("src/lib/release-data-validation");

let Patch: RouteModule["PATCH"];
let Post: RouteModule["POST"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockCreateErrorResponse: jest.MockedFunction<
  ApiHelpersModule["createErrorResponse"]
>;
let mockCratesFirst: typeof dbMock.orm.Crates.first;
let mockCrateReleasesFirst: typeof dbMock.orm.CrateReleases.first;
let mockCrateReleasesCreate: typeof dbMock.orm.CrateReleases.create;
let mockCrateReleasesUpdateAndCount: typeof dbMock.orm.CrateReleases.updateAndCount;
let mockAudit: jest.MockedFunction<ApiHelpersModule["auditDatabaseOperation"]>;
let mockValidateRelease: jest.MockedFunction<
  ReleaseValidationModule["validateReleaseDataForStorage"]
>;
let mockGetPrependSortOrder: jest.MockedFunction<
  CrateLayoutModule["getPrependCrateLayoutSortOrderForCrate"]
>;

const CRATE_ID = "crate-1";
const USER_ID = 42;

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: USER_ID,
  username: "crate-digger",
});

const createPatchRequest = (body: unknown) =>
  new NextRequest(`http://localhost/api/crates/${CRATE_ID}/releases`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

const createPostRequest = (body: unknown) =>
  new NextRequest(`http://localhost/api/crates/${CRATE_ID}/releases`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const routeParams = Promise.resolve({ id: CRATE_ID });

beforeAll(async () => {
  const [routeModule, apiHelpers, releaseValidation, crateLayout] =
    await Promise.all([
      import("src/app/api/crates/[id]/releases/route"),
      import("src/lib/api-helpers"),
      import("src/lib/release-data-validation"),
      import("src/lib/crate-layout.server"),
    ]);

  Patch = routeModule.PATCH;
  Post = routeModule.POST;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockCreateErrorResponse = jest.mocked(apiHelpers.createErrorResponse);
  mockCratesFirst = dbMock.orm.Crates.first;
  mockCrateReleasesFirst = dbMock.orm.CrateReleases.first;
  mockCrateReleasesCreate = dbMock.orm.CrateReleases.create;
  mockCrateReleasesUpdateAndCount = dbMock.orm.CrateReleases.updateAndCount;
  mockAudit = jest.mocked(apiHelpers.auditDatabaseOperation);
  mockValidateRelease = jest.mocked(
    releaseValidation.validateReleaseDataForStorage,
  );
  mockGetPrependSortOrder = jest.mocked(
    crateLayout.getPrependCrateLayoutSortOrderForCrate,
  );
});

describe("PATCH /api/crates/[id]/releases", () => {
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
  });

  it("returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Patch(createPatchRequest({ clear_found: true }), {
      params: routeParams,
    });

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
    expect(mockCratesFirst).not.toHaveBeenCalled();
  });

  it("returns 400 when clear_found is not true", async () => {
    const response = await Patch(createPatchRequest({ clear_found: false }), {
      params: routeParams,
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "clear_found must be true",
    });
    expect(mockCratesFirst).not.toHaveBeenCalled();
  });

  it("returns 404 when crate is not found", async () => {
    mockCratesFirst.mockResolvedValue(null);

    const response = await Patch(createPatchRequest({ clear_found: true }), {
      params: routeParams,
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Crate not found",
    });
    expect(mockCrateReleasesUpdateAndCount).not.toHaveBeenCalled();
  });

  it("clears packed status for all releases in the crate", async () => {
    mockCratesFirst.mockResolvedValue({ id: CRATE_ID });
    mockCrateReleasesUpdateAndCount.mockResolvedValue(3);

    const response = await Patch(createPatchRequest({ clear_found: true }), {
      params: routeParams,
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      success: true,
      cleared_count: 3,
    });
    expect(mockCratesFirst).toHaveBeenCalled();
    expect(mockCrateReleasesUpdateAndCount).toHaveBeenCalledWith({
      foundAt: null,
    });
    expect(mockAudit).toHaveBeenCalledWith(
      USER_ID,
      "CrateRelease",
      "update",
      CRATE_ID,
      {
        crate_id: CRATE_ID,
        clear_found: true,
        cleared_count: 3,
      },
    );
    expect(response.headers.get("Cache-Control")).toBe(
      "private, no-store, no-cache, must-revalidate, proxy-revalidate",
    );
  });

  it("maps unexpected failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("update failed");
    mockCratesFirst.mockRejectedValue(failure);

    const response = await Patch(createPatchRequest({ clear_found: true }), {
      params: routeParams,
    });

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure);
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });
});

describe("POST /api/crates/[id]/releases", () => {
  const instanceId = 9001;
  const release = releaseFactory.withRuntimeNumericInstanceId(instanceId);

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
    mockCratesFirst.mockResolvedValue({ id: CRATE_ID });
    mockValidateRelease.mockReturnValue({
      release: { ...release, instance_id: String(instanceId) },
    });
    mockCrateReleasesFirst.mockResolvedValue(null);
    mockCrateReleasesCreate.mockResolvedValue({});
  });

  it("returns auth error when user is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Post(createPostRequest(release), {
      params: routeParams,
    });

    expect(response.status).toBe(401);
    expect(mockCrateReleasesCreate).not.toHaveBeenCalled();
  });

  it("returns 404 when crate is not found", async () => {
    mockCratesFirst.mockResolvedValue(null);

    const response = await Post(createPostRequest(release), {
      params: routeParams,
    });

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "Crate not found",
    });
    expect(mockValidateRelease).not.toHaveBeenCalled();
  });

  it("returns 400 when request body is not valid JSON", async () => {
    const consoleSpy = suppressConsoleError();
    const response = await Post(createPostRequest("{"), {
      params: routeParams,
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid request body",
    });
    expect(mockValidateRelease).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("returns 400 when release data fails validation", async () => {
    mockValidateRelease.mockReturnValue({ error: "Invalid release data" });

    const response = await Post(createPostRequest({}), {
      params: routeParams,
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Invalid release data",
    });
    expect(mockCrateReleasesCreate).not.toHaveBeenCalled();
  });

  it("returns 409 when the release is already in the crate", async () => {
    mockCrateReleasesFirst.mockResolvedValue({
      instanceId: String(instanceId),
    });

    const response = await Post(createPostRequest(release), {
      params: routeParams,
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Release already in crate",
    });
    expect(mockCrateReleasesCreate).not.toHaveBeenCalled();
  });

  it("adds a release to the crate with layout prepend sort order", async () => {
    const response = await Post(createPostRequest(release), {
      params: routeParams,
    });

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(mockGetVerifiedUser).toHaveBeenCalledWith(
      expect.any(NextRequest),
      true,
    );
    expect(mockGetPrependSortOrder).toHaveBeenCalledWith({
      userId: USER_ID,
      crateId: CRATE_ID,
      tx: expect.objectContaining({ orm: expect.any(Object) }),
    });
    expect(mockCrateReleasesCreate).toHaveBeenCalledWith({
      userId: USER_ID,
      crateId: CRATE_ID,
      instanceId: String(instanceId),
      releaseData: expect.objectContaining({
        instance_id: String(instanceId),
      }),
      sortOrder: 1000,
    });
    expect(mockAudit).toHaveBeenCalledWith(
      USER_ID,
      "CrateRelease",
      "create",
      String(instanceId),
      { crate_id: CRATE_ID },
    );
  });

  it("maps unexpected failures through createErrorResponse", async () => {
    const consoleSpy = suppressConsoleError();
    const failure = new Error("create failed");
    mockCrateReleasesCreate.mockRejectedValue(failure);

    const response = await Post(createPostRequest(release), {
      params: routeParams,
    });

    expect(mockCreateErrorResponse).toHaveBeenCalledWith(failure);
    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });
});
