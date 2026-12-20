import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { NextRequest, NextResponse } from "next/server";
import { COLLECTION_COMMAND_GATEWAY_KEY_ENV } from "src/constants/collectionCommand.constants";
import { collectionCommandIntentGenerationFactory } from "src/tests/factories/CollectionCommandIntentGeneration.factory";
import { verifiedDiscogsUserFactory } from "src/tests/factories/VerifiedDiscogsUser.factory";

type GenerateTextResult = {
  output: unknown;
  usage?: { inputTokens: number; outputTokens: number; totalTokens: number };
};

const mockGenerateText =
  jest.fn<(options?: unknown) => Promise<GenerateTextResult>>();

jest.mock("@ai-sdk/gateway", () => ({
  gateway: (modelId: string) => modelId,
}));

jest.mock("ai", () => ({
  generateText: (options: unknown) => mockGenerateText(options),
  Output: {
    object: (config: unknown) => config,
  },
}));

jest.mock("src/lib/api-helpers");

jest.mock("src/lib/support-project-toast.server", () => ({
  maybeQueueSupportToastAfterFirstCollectionAsk: jest.fn(async () => ({
    showSupportProjectToast: false,
  })),
}));

type RouteModule =
  typeof import("src/app/api/collection/interpret-prompt/route");
type ApiHelpersModule = typeof import("src/lib/api-helpers");

let Post: RouteModule["POST"];
let mockGetVerifiedUser: jest.MockedFunction<
  ApiHelpersModule["getVerifiedUserFromRequestWithRateLimit"]
>;

const verifiedUser = verifiedDiscogsUserFactory.asVerifiedResult({
  userId: 42,
});

const expectedSafetyIdentifier = createHash("sha256")
  .update("42", "utf8")
  .digest("hex");

beforeEach(async () => {
  jest.resetModules();
  mockGenerateText.mockReset();
  process.env[COLLECTION_COMMAND_GATEWAY_KEY_ENV] = "test-gateway-key";

  const apiHelpers = await import("src/lib/api-helpers");
  mockGetVerifiedUser = jest.mocked(
    apiHelpers.getVerifiedUserFromRequestWithRateLimit,
  );
  mockGetVerifiedUser.mockResolvedValue(verifiedUser);

  mockGenerateText.mockResolvedValue({
    output: collectionCommandIntentGenerationFactory.withStyles(["Techno"], {
      selectedYears: [2018],
    }),
    usage: { inputTokens: 4, outputTokens: 12, totalTokens: 16 },
  });

  const route = await import("src/app/api/collection/interpret-prompt/route");
  Post = route.POST;
});

describe("POST /api/collection/interpret-prompt gateway integration", () => {
  it("when filter interpret runs, forwards reportingUserId to AI Gateway providerOptions", async () => {
    const response = await Post(
      new NextRequest("http://localhost/api/collection/interpret-prompt", {
        method: "POST",
        body: JSON.stringify({ prompt: "Show me techno from 2018" }),
      }),
    );

    expect(response.status).toBe(200);
    expect(mockGenerateText).toHaveBeenCalled();
    expect(mockGenerateText).toHaveBeenCalledWith(
      expect.objectContaining({
        providerOptions: expect.objectContaining({
          gateway: expect.objectContaining({
            user: "42",
            safetyIdentifier: expectedSafetyIdentifier,
            tags: expect.arrayContaining(["feature:collection-ask"]),
          }),
        }),
        telemetry: expect.objectContaining({
          functionId: "collection-command-filter-interpret",
        }),
      }),
    );

    const body = (await response.json()) as {
      mode: string;
      intent: { selectedStyles: string[] };
    };
    expect(body.mode).toBe("filter");
    expect(body.intent.selectedStyles).toContain("Techno");
  });

  it("returns 401 when session is not verified", async () => {
    mockGetVerifiedUser.mockResolvedValue({
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    });

    const response = await Post(
      new NextRequest("http://localhost/api/collection/interpret-prompt", {
        method: "POST",
        body: JSON.stringify({ prompt: "Show me techno from 2018" }),
      }),
    );

    expect(response.status).toBe(401);
    expect(mockGenerateText).not.toHaveBeenCalled();
  });
});
