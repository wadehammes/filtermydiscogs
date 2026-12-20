import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { userPreferencesFactory } from "src/tests/factories/UserPreferences.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/api-helpers", () => ({
  getVerifiedUserFromRequestWithRateLimit: jest.fn(),
}));

jest.mock("src/lib/support-project-toast.server", () => ({
  ...jest.requireActual<typeof import("src/lib/support-project-toast.server")>(
    "src/lib/support-project-toast.server",
  ),
  maybeQueueSupportToastAfterFirstSavedView: jest.fn(),
}));

type RouteModule = typeof import("src/app/api/user/preferences/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");

let Get: RouteModule["GET"];
let Patch: RouteModule["PATCH"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockUsersFirst: typeof dbMock.orm.Users.first;
let mockUsersUpsert: typeof dbMock.orm.Users.upsert;

const USER_ID = 42;
const USERNAME = "crate-digger";

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: USER_ID,
  username: USERNAME,
});

const defaultPreferences = userPreferencesFactory.defaults();

beforeAll(async () => {
  const [routeModule, apiHelpers] = await Promise.all([
    import("src/app/api/user/preferences/route"),
    import("src/lib/api-helpers"),
  ]);

  Get = routeModule.GET;
  Patch = routeModule.PATCH;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockUsersFirst = dbMock.orm.Users.first;
  mockUsersUpsert = dbMock.orm.Users.upsert;
});

describe("/api/user/preferences", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    const supportToastServer = await import(
      "src/lib/support-project-toast.server"
    );
    jest
      .mocked(supportToastServer.maybeQueueSupportToastAfterFirstSavedView)
      .mockResolvedValue({ showSupportProjectToast: false });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockUsersFirst.mockResolvedValue({
      preferences: defaultPreferences,
    });
    mockUsersUpsert.mockResolvedValue({
      preferences: {
        ...defaultPreferences,
        theme: "dark",
      },
    });
  });

  it("returns 401 when the session is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const getResponse = await Get(
      new NextRequest("http://localhost/api/user/preferences"),
    );
    const patchResponse = await Patch(
      new NextRequest("http://localhost/api/user/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: "dark" }),
      }),
    );

    expect(getResponse.status).toBe(401);
    expect(patchResponse.status).toBe(401);
    expect(mockUsersFirst).not.toHaveBeenCalled();
    expect(mockUsersUpsert).not.toHaveBeenCalled();
  });

  it("GET returns stored preferences without writing", async () => {
    const response = await Get(
      new NextRequest("http://localhost/api/user/preferences"),
    );

    expect(response.status).toBe(200);
    expect(mockUsersFirst).toHaveBeenCalled();
    expect(mockUsersUpsert).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      preferences: defaultPreferences,
    });
  });

  it("GET returns defaults when the user row is missing", async () => {
    mockUsersFirst.mockResolvedValue(null);

    const response = await Get(
      new NextRequest("http://localhost/api/user/preferences"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      preferences: defaultPreferences,
    });
  });

  it("PATCH upserts merged preferences in one round trip", async () => {
    const response = await Patch(
      new NextRequest("http://localhost/api/user/preferences", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ theme: "dark" }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockUsersUpsert).toHaveBeenCalledWith({
      create: {
        discogsUserId: USER_ID,
        username: USERNAME,
        preferences: expect.objectContaining({ theme: "dark" }),
        updatedAt: expect.any(String),
      },
      update: {
        username: USERNAME,
        preferences: expect.objectContaining({ theme: "dark" }),
        updatedAt: expect.any(String),
      },
      conflictOn: { discogsUserId: USER_ID },
    });
    await expect(response.json()).resolves.toEqual({
      preferences: {
        ...defaultPreferences,
        theme: "dark",
      },
    });
  });

  it("when first saved view queues a toast, PATCH upsert preserves refreshed engagement", async () => {
    const supportToastServer = await import(
      "src/lib/support-project-toast.server"
    );
    jest
      .mocked(supportToastServer.maybeQueueSupportToastAfterFirstSavedView)
      .mockResolvedValue({
        showSupportProjectToast: true,
        supportProjectToastContext: "firstSavedView",
      });
    mockUsersFirst
      .mockResolvedValueOnce({
        preferences: {
          ...defaultPreferences,
          filterViews: [],
        },
      })
      .mockResolvedValueOnce({
        preferences: {
          ...defaultPreferences,
          _engagement: { firstSavedViewDone: true },
        },
      });
    mockUsersUpsert.mockResolvedValue({
      preferences: {
        ...defaultPreferences,
        theme: "dark",
      },
    });

    const firstView = {
      id: "view-techno",
      name: "Techno digs",
      filters: defaultPreferences.filters,
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const response = await Patch(
      new NextRequest("http://localhost/api/user/preferences", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filterViews: [firstView],
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockUsersFirst).toHaveBeenCalledTimes(2);
    const upsertPayload = mockUsersUpsert.mock.calls[0]?.[0];
    expect(upsertPayload?.update?.preferences).toMatchObject({
      _engagement: { firstSavedViewDone: true },
    });
    await expect(response.json()).resolves.toEqual(
      expect.objectContaining({
        showSupportProjectToast: true,
        supportProjectToastContext: "firstSavedView",
      }),
    );
  });

  it("PATCH rejects invalid filter payloads", async () => {
    const response = await Patch(
      new NextRequest("http://localhost/api/user/preferences", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          filters: {
            selectedStyles: "Rock",
          },
        }),
      }),
    );

    expect(response.status).toBe(400);
    expect(mockUsersUpsert).not.toHaveBeenCalled();
  });
});
