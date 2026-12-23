import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV } from "src/constants/collectionCommand.constants";

const mockGenerateStructuredOutput =
  jest.fn<(options?: unknown) => Promise<{ output: unknown }>>();

jest.mock("src/lib/collection-command-gateway.server", () => ({
  generateCollectionCommandStructuredOutput: (options: unknown) =>
    mockGenerateStructuredOutput(options),
}));

const mockLogGatewayContext = jest.fn();

jest.mock("src/lib/logCollectionCommandSetListGatewayContext.server", () => ({
  logCollectionCommandSetListGatewayContext: (...args: unknown[]) =>
    mockLogGatewayContext(...args),
}));

const mockLogSanitizedApiRouteFailure = jest.fn();

jest.mock("src/lib/api-helpers", () => ({
  logSanitizedApiRouteFailure: (...args: unknown[]) =>
    mockLogSanitizedApiRouteFailure(...args),
}));

import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import { collectionCommandSetListGenerationFactory } from "src/tests/factories/CollectionCommandSetListGeneration.factory";

const originalModelEnv = process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV];

const ambientSetCandidates = () =>
  collectionCommandSetListCandidateFactory.catalog(8, {
    genres: ["Electronic"],
    styles: ["Ambient"],
  });

describe("recommendCollectionCommandSetList", () => {
  let recommendCollectionCommandSetList: typeof import("src/lib/collection-command-set-list.server").recommendCollectionCommandSetList;

  beforeEach(async () => {
    jest.resetModules();
    mockGenerateStructuredOutput.mockReset();
    mockLogGatewayContext.mockReset();
    mockLogSanitizedApiRouteFailure.mockReset();
    process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV] =
      "openai/gpt-4.1-mini";
    ({ recommendCollectionCommandSetList } = await import(
      "src/lib/collection-command-set-list.server"
    ));
  });

  afterEach(() => {
    if (originalModelEnv === undefined) {
      delete process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV];
    } else {
      process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV] = originalModelEnv;
    }
  });

  it("when the gateway returns a valid set-list, returns the parsed recommendation", async () => {
<<<<<<< HEAD
    const candidates = ambientSetCandidates();
=======
    const candidates = collectionCommandSetListCandidateFactory.catalog(8, {
      genres: ["Electronic"],
      styles: ["Ambient"],
    });
>>>>>>> ea437180 (test(collection-ask): stabilize set-list server spec catalog styles)
    const modelOutput = collectionCommandSetListGenerationFactory.build();
    mockGenerateStructuredOutput.mockResolvedValue({ output: modelOutput });

    const result = await recommendCollectionCommandSetList({
      prompt: "late night ambient set",
      candidates,
      reportingUserId: "77",
    });

    expect(result).not.toBeNull();
    expect(result?.picks).toHaveLength(8);
    expect(mockGenerateStructuredOutput).toHaveBeenCalledTimes(1);
    expect(mockGenerateStructuredOutput).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: "set-list",
        modelId: "openai/gpt-4.1-mini",
        reportingUserId: "77",
      }),
    );
    expect(mockLogGatewayContext).toHaveBeenCalled();
  });

  it("when the first pass has no output, retries generation with a required pick count prompt", async () => {
<<<<<<< HEAD
    const candidates = ambientSetCandidates();
=======
    const candidates = collectionCommandSetListCandidateFactory.catalog(8, {
      genres: ["Electronic"],
      styles: ["Ambient"],
    });
>>>>>>> ea437180 (test(collection-ask): stabilize set-list server spec catalog styles)
    const modelOutput = collectionCommandSetListGenerationFactory.build();
    mockGenerateStructuredOutput
      .mockResolvedValueOnce({ output: null })
      .mockResolvedValueOnce({ output: modelOutput });

    const result = await recommendCollectionCommandSetList({
      prompt: "late night ambient set",
      candidates,
    });

    expect(result).not.toBeNull();
    expect(mockGenerateStructuredOutput).toHaveBeenCalledTimes(2);
    expect(mockGenerateStructuredOutput.mock.calls[1]?.[0]).toEqual(
      expect.objectContaining({
        prompt: expect.stringContaining("REQUIRED: The picks array must list"),
      }),
    );
  });

  it("when generation throws, logs a sanitized route failure and returns null", async () => {
    const candidates = collectionCommandSetListCandidateFactory.catalog(8, {
      genres: ["Electronic"],
      styles: ["Downtempo"],
    });
    const gatewayError = new Error("gateway unavailable");
    mockGenerateStructuredOutput.mockRejectedValue(gatewayError);

    const result = await recommendCollectionCommandSetList({
      prompt: "downtempo crate",
      candidates,
    });

    expect(result).toBeNull();
    expect(mockLogSanitizedApiRouteFailure).toHaveBeenCalledWith(
      "collection-command-set-list",
      gatewayError,
      "Collection command set list recommend failed",
    );
  });
});
