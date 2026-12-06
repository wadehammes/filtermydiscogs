import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  COLLECTION_COMMAND_AI_MODEL_ENV,
  COLLECTION_COMMAND_GATEWAY_KEY_ENV,
  DEFAULT_COLLECTION_COMMAND_AI_MODEL,
} from "src/constants/collectionCommand.constants";
import { COLLECTION_COMMAND_SET_LIST_PICK_MIN } from "src/constants/collectionCommandSetList.constants";

const mockGenerateStructuredOutput =
  jest.fn<(options?: unknown) => Promise<{ output?: unknown }>>();

const mockResolveInterpretMode =
  jest.fn<(prompt: string, reportingUserId?: string) => Promise<string>>();

const mockRecommendSetList = jest.fn<(options?: unknown) => Promise<unknown>>();

const mockLogSanitizedApiRouteFailure = jest.fn();

jest.mock("src/lib/collection-command-gateway.server", () => ({
  generateCollectionCommandStructuredOutput: (options: unknown) =>
    mockGenerateStructuredOutput(options),
}));

jest.mock("src/lib/collection-command-mode.server", () => ({
  resolveCollectionCommandInterpretMode: (
    prompt: string,
    reportingUserId?: string,
  ) => mockResolveInterpretMode(prompt, reportingUserId),
}));

jest.mock("src/lib/collection-command-set-list.server", () => ({
  recommendCollectionCommandSetList: (options: unknown) =>
    mockRecommendSetList(options),
}));

jest.mock("src/lib/api-helpers", () => ({
  logSanitizedApiRouteFailure: (...args: unknown[]) =>
    mockLogSanitizedApiRouteFailure(...args),
}));

import { collectionCommandIntentGenerationFactory } from "src/tests/factories/CollectionCommandIntentGeneration.factory";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";

const originalEnv = { ...process.env };

const reportingUserId = "42";

describe("interpretCollectionCommand", () => {
  let interpretCollectionCommand: typeof import("src/lib/collection-command-interpret.server").interpretCollectionCommand;

  beforeEach(async () => {
    jest.resetModules();
    mockGenerateStructuredOutput.mockReset();
    mockResolveInterpretMode.mockReset();
    mockRecommendSetList.mockReset();
    mockLogSanitizedApiRouteFailure.mockReset();
    delete process.env[COLLECTION_COMMAND_AI_MODEL_ENV];
    delete process.env[COLLECTION_COMMAND_GATEWAY_KEY_ENV];
    delete process.env.VERCEL_OIDC_TOKEN;
    ({ interpretCollectionCommand } = await import(
      "src/lib/collection-command-interpret.server"
    ));
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("when gateway credentials are missing, returns not_configured", async () => {
    const result = await interpretCollectionCommand({
      prompt: "techno vinyl",
      reportingUserId,
    });

    expect(result).toEqual({ error: "not_configured" });
    expect(mockResolveInterpretMode).not.toHaveBeenCalled();
    expect(mockGenerateStructuredOutput).not.toHaveBeenCalled();
    expect(mockRecommendSetList).not.toHaveBeenCalled();
  });

  it("when only the Vercel OIDC token is set, still classifies the prompt", async () => {
    process.env.VERCEL_OIDC_TOKEN = "oidc-test-token";
    mockResolveInterpretMode.mockResolvedValue("filter");
    mockGenerateStructuredOutput.mockResolvedValue({});

    const result = await interpretCollectionCommand({
      prompt: "techno vinyl",
      reportingUserId,
    });

    expect(result).toEqual({ error: "interpret_failed" });
    expect(mockResolveInterpretMode).toHaveBeenCalledWith(
      "techno vinyl",
      reportingUserId,
    );
  });

  it("when set-list mode has fewer candidates than the pick minimum, returns set_list_requires_catalog", async () => {
    process.env[COLLECTION_COMMAND_GATEWAY_KEY_ENV] = "test-gateway-key";
    mockResolveInterpretMode.mockResolvedValue("setList");
    const candidates = collectionCommandSetListCandidateFactory.buildList(
      COLLECTION_COMMAND_SET_LIST_PICK_MIN - 1,
    );

    const result = await interpretCollectionCommand({
      prompt: "late night listening set",
      reportingUserId,
      candidates,
    });

    expect(result).toEqual({ error: "set_list_requires_catalog" });
    expect(mockRecommendSetList).not.toHaveBeenCalled();
    expect(mockGenerateStructuredOutput).not.toHaveBeenCalled();
  });

  it("when set-list recommend succeeds, returns the set list", async () => {
    process.env[COLLECTION_COMMAND_GATEWAY_KEY_ENV] = "test-gateway-key";
    mockResolveInterpretMode.mockResolvedValue("setList");
    const candidates = collectionCommandSetListCandidateFactory.buildList(
      COLLECTION_COMMAND_SET_LIST_PICK_MIN,
    );
    const setList = collectionCommandSetListRecommendationFactory.build();
    mockRecommendSetList.mockResolvedValue(setList);

    const result = await interpretCollectionCommand({
      prompt: "late night listening set",
      reportingUserId,
      candidates,
    });

    expect(result).toEqual({ mode: "setList", setList });
    expect(mockRecommendSetList).toHaveBeenCalledWith({
      prompt: "late night listening set",
      candidates,
      reportingUserId,
    });
  });

  it("when set-list recommend returns null, returns interpret_failed", async () => {
    process.env[COLLECTION_COMMAND_GATEWAY_KEY_ENV] = "test-gateway-key";
    mockResolveInterpretMode.mockResolvedValue("setList");
    mockRecommendSetList.mockResolvedValue(null);

    const result = await interpretCollectionCommand({
      prompt: "late night listening set",
      reportingUserId,
      candidates: collectionCommandSetListCandidateFactory.buildList(
        COLLECTION_COMMAND_SET_LIST_PICK_MIN,
      ),
    });

    expect(result).toEqual({ error: "interpret_failed" });
  });

  it("when filter output is empty, returns interpret_failed", async () => {
    process.env[COLLECTION_COMMAND_GATEWAY_KEY_ENV] = "test-gateway-key";
    mockResolveInterpretMode.mockResolvedValue("filter");
    mockGenerateStructuredOutput.mockResolvedValue({});

    const result = await interpretCollectionCommand({
      prompt: "something mellow",
      reportingUserId,
      collectionStyleTags: ["Deep House"],
      collectionFormatTags: ["Vinyl"],
    });

    expect(result).toEqual({ error: "interpret_failed" });
    expect(mockGenerateStructuredOutput).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: "filter-interpret",
        modelId: DEFAULT_COLLECTION_COMMAND_AI_MODEL,
        prompt: "something mellow",
        reportingUserId,
        system: expect.stringContaining("Deep House"),
      }),
    );
    const generateOptions = mockGenerateStructuredOutput.mock.calls[0]?.[0] as {
      system: string;
    };
    expect(generateOptions.system).toContain("Vinyl");
    expect(mockRecommendSetList).not.toHaveBeenCalled();
  });

  it("when filter output parses, applies prompt rules before returning intent", async () => {
    process.env[COLLECTION_COMMAND_GATEWAY_KEY_ENV] = "test-gateway-key";
    mockResolveInterpretMode.mockResolvedValue("filter");
    mockGenerateStructuredOutput.mockResolvedValue({
      output: collectionCommandIntentGenerationFactory.build(),
    });

    const result = await interpretCollectionCommand({
      prompt: "Deep House from 2018 that aren't House",
      reportingUserId,
    });

    expect(result).toMatchObject({
      mode: "filter",
      intent: {
        selectedStyles: ["Deep House"],
        excludedStyles: ["House"],
        selectedYears: [2018],
      },
    });
  });

  it("when filter generation throws, returns interpret_failed and logs the failure", async () => {
    process.env[COLLECTION_COMMAND_GATEWAY_KEY_ENV] = "test-gateway-key";
    mockResolveInterpretMode.mockResolvedValue("filter");
    const failure = new Error("gateway down");
    mockGenerateStructuredOutput.mockRejectedValue(failure);

    const result = await interpretCollectionCommand({
      prompt: "techno vinyl",
      reportingUserId,
    });

    expect(result).toEqual({ error: "interpret_failed" });
    expect(mockLogSanitizedApiRouteFailure).toHaveBeenCalledWith(
      "collection-command-interpret",
      failure,
      "Collection command interpret failed",
    );
  });
});
