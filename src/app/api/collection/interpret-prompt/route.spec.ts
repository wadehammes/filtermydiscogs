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
jest.mock("src/lib/collection-command-interpret.server", () => ({
  interpretCollectionCommand: jest.fn(),
}));

jest.mock("src/lib/support-project-toast.server", () => ({
  maybeQueueSupportToastAfterFirstCollectionAsk: jest.fn(),
}));

type RouteModule =
  typeof import("src/app/api/collection/interpret-prompt/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");
type InterpretModule =
  typeof import("src/lib/collection-command-interpret.server");

let Post: RouteModule["POST"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;
let mockInterpret: jest.MockedFunction<
  InterpretModule["interpretCollectionCommand"]
>;

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
});

beforeAll(async () => {
  const route = await import("src/app/api/collection/interpret-prompt/route");
  Post = route.POST;
});

beforeEach(async () => {
  const apiHelpers = await import("src/lib/api-helpers");
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );

  const interpretModule = await import(
    "src/lib/collection-command-interpret.server"
  );
  mockInterpret = jest.mocked(interpretModule.interpretCollectionCommand);

  const supportToastServer = await import(
    "src/lib/support-project-toast.server"
  );
  jest
    .mocked(supportToastServer.maybeQueueSupportToastAfterFirstCollectionAsk)
    .mockResolvedValue({ showSupportProjectToast: false });
});

describe("POST /api/collection/interpret-prompt", () => {
  it("returns 401 when session is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Post(
      new NextRequest("http://localhost/api/collection/interpret-prompt", {
        method: "POST",
        body: JSON.stringify({ prompt: "techno vinyl" }),
      }),
    );

    expect(response.status).toBe(401);
  });

  it("when body includes facet tags, forwards collectionStyleTags and collectionFormatTags to interpret", async () => {
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockInterpret.mockResolvedValue({
      mode: "filter",
      intent: collectionCommandIntentFactory.withStyles(["Techno"]),
    });

    const collectionStyleTags = ["Techno", "Deep House"];
    const collectionFormatTags = ["Vinyl"];

    await Post(
      new NextRequest("http://localhost/api/collection/interpret-prompt", {
        method: "POST",
        body: JSON.stringify({
          prompt: "techno on vinyl",
          collectionStyleTags,
          collectionFormatTags,
        }),
      }),
    );

    expect(mockInterpret).toHaveBeenCalledWith({
      prompt: "techno on vinyl",
      reportingUserId: "42",
      collectionStyleTags,
      collectionFormatTags,
    });
  });

  it("when first Collection Ask queues a toast, includes support toast fields", async () => {
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockInterpret.mockResolvedValue({
      mode: "filter",
      intent: collectionCommandIntentFactory.withStyles(["Techno"]),
    });
    const supportToastServer = await import(
      "src/lib/support-project-toast.server"
    );
    jest
      .mocked(supportToastServer.maybeQueueSupportToastAfterFirstCollectionAsk)
      .mockResolvedValue({
        showSupportProjectToast: true,
        supportProjectToastContext: "collectionAsk",
      });

    const response = await Post(
      new NextRequest("http://localhost/api/collection/interpret-prompt", {
        method: "POST",
        body: JSON.stringify({ prompt: "techno on vinyl" }),
      }),
    );
    const body = (await response.json()) as {
      showSupportProjectToast: boolean;
      supportProjectToastContext: string;
    };

    expect(response.status).toBe(200);
    expect(body.showSupportProjectToast).toBe(true);
    expect(body.supportProjectToastContext).toBe("collectionAsk");
  });

  it("returns filter intent when interpret succeeds", async () => {
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockInterpret.mockResolvedValue({
      mode: "filter",
      intent: collectionCommandIntentFactory.withStyles(["Techno"], {
        selectedFormats: ["Vinyl"],
      }),
    });

    const response = await Post(
      new NextRequest("http://localhost/api/collection/interpret-prompt", {
        method: "POST",
        body: JSON.stringify({ prompt: "techno on vinyl" }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockInterpret).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: "techno on vinyl",
        reportingUserId: "42",
      }),
    );
    const body = (await response.json()) as {
      mode: string;
      intent: { selectedStyles: string[] };
    };
    expect(body.mode).toBe("filter");
    expect(body.intent.selectedStyles).toContain("Techno");
  });

  it("returns set list when interpret succeeds in set mode", async () => {
    const setList = collectionCommandSetListRecommendationFactory.build();
    mockGetVerifiedUser.mockResolvedValue(verifiedUser);
    mockInterpret.mockResolvedValue({ mode: "setList", setList });

    const response = await Post(
      new NextRequest("http://localhost/api/collection/interpret-prompt", {
        method: "POST",
        body: JSON.stringify({ prompt: "90 min DJ set for a basement bar" }),
      }),
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      mode: string;
      setList: { setTitle: string };
    };
    expect(body.mode).toBe("setList");
    expect(body.setList.setTitle).toBe(setList.setTitle);
  });
});
