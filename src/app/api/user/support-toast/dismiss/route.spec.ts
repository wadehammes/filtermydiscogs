import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

jest.mock("src/lib/api-helpers", () => ({
  getVerifiedUserFromRequestWithRateLimit: jest.fn(),
}));

jest.mock("src/lib/user.server", () => ({
  dismissSupportProjectToastForUser: jest.fn(),
}));

type RouteModule =
  typeof import("src/app/api/user/support-toast/dismiss/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type UserServerModule = typeof import("src/lib/user.server");

let Post: RouteModule["POST"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockDismissSupportProjectToastForUser: jest.MockedFunction<
  UserServerModule["dismissSupportProjectToastForUser"]
>;

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
});

beforeAll(async () => {
  const [routeModule, apiHelpers, userServer] = await Promise.all([
    import("src/app/api/user/support-toast/dismiss/route"),
    import("src/lib/api-helpers"),
    import("src/lib/user.server"),
  ]);

  Post = routeModule.POST;
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockDismissSupportProjectToastForUser = jest.mocked(
    userServer.dismissSupportProjectToastForUser,
  );
});

describe("POST /api/user/support-toast/dismiss", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(NextResponse, "json").mockImplementation((body, init) => {
      return new NextResponse(JSON.stringify(body), init);
    });
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockDismissSupportProjectToastForUser.mockResolvedValue(undefined);
  });

  it("dismisses the support toast for the verified user", async () => {
    const response = await Post(
      new NextRequest("http://localhost/api/user/support-toast/dismiss", {
        method: "POST",
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(mockDismissSupportProjectToastForUser).toHaveBeenCalledWith(42);
    expect(mockGetVerifiedUser).toHaveBeenCalledWith(
      expect.any(NextRequest),
      true,
    );
  });

  it("returns auth error when the session is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Post(
      new NextRequest("http://localhost/api/user/support-toast/dismiss", {
        method: "POST",
      }),
    );

    expect(response.status).toBe(401);
    expect(mockDismissSupportProjectToastForUser).not.toHaveBeenCalled();
  });
});
