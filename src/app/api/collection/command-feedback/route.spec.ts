import {
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { collectionCommandIntentFactory } from "src/tests/factories/CollectionCommandIntent.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

jest.mock("src/lib/api-helpers");
jest.mock("src/lib/db", () => ({
  prisma: {
    collectionCommandFeedback: {
      create: jest.fn(),
    },
  },
}));

type RouteModule =
  typeof import("src/app/api/collection/command-feedback/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type DbModule = typeof import("src/lib/db");

let POST: RouteModule["POST"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockCreate: jest.MockedFunction<
  DbModule["prisma"]["collectionCommandFeedback"]["create"]
>;

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
});

beforeAll(async () => {
  const route = await import("src/app/api/collection/command-feedback/route");
  POST = route.POST;
});

beforeEach(async () => {
  const apiHelpers = await import("src/lib/api-helpers");
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );

  const db = await import("src/lib/db");
  mockCreate = jest.mocked(db.prisma.collectionCommandFeedback.create);
});

describe("POST /api/collection/command-feedback", () => {
  it("returns 401 when session is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await POST(
      new NextRequest("http://localhost/api/collection/command-feedback", {
        method: "POST",
        body: JSON.stringify({
          category: "other",
          prompt: "techno",
          mode: "filter",
          outputSnapshot: { version: 1, matchCount: 0, facts: [] },
        }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it("stores filter feedback and returns id", async () => {
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockCreate.mockResolvedValue({
      id: "feedback-uuid",
    } as Awaited<ReturnType<typeof mockCreate>>);

    const intent = collectionCommandIntentFactory.withStyles(["Techno"]);
    const response = await POST(
      new NextRequest("http://localhost/api/collection/command-feedback", {
        method: "POST",
        body: JSON.stringify({
          category: "preview_wrong",
          prompt: "techno vinyl",
          mode: "filter",
          outputSnapshot: {
            version: 1,
            matchCount: 3,
            facts: [{ label: "Style", value: "Techno" }],
            intent,
          },
          details: "Wrong count",
        }),
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ id: "feedback-uuid" });
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          user_id: 42,
          mode: "filter",
          category: "preview_wrong",
          prompt: "techno vinyl",
        }),
      }),
    );
  });

  it("stores set-list pick feedback with reported pick fields", async () => {
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockCreate.mockResolvedValue({
      id: "pick-feedback-id",
    } as Awaited<ReturnType<typeof mockCreate>>);

    const setList = collectionCommandSetListRecommendationFactory.build();
    const response = await POST(
      new NextRequest("http://localhost/api/collection/command-feedback", {
        method: "POST",
        body: JSON.stringify({
          category: "set_list_pick_wrong",
          prompt: "90 min house set",
          mode: "setList",
          outputSnapshot: { version: 1, setList },
          reportedPick: {
            releaseId: setList.picks[0]?.releaseId ?? 1,
            position: 1,
            role: "OPENER",
            rationale: "Too bold for open",
          },
        }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          mode: "setList",
          release_id: setList.picks[0]?.releaseId,
          pick_position: 1,
        }),
      }),
    );
  });
});
