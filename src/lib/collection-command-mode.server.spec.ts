import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { collectionCommandModeGenerationSchema } from "src/lib/validation/collectionCommandMode.schemas";
import type { z } from "zod";

type GenerateTextResult = {
  output: z.infer<typeof collectionCommandModeGenerationSchema>;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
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

const mockRecordClassifyFallback = jest.fn();

jest.mock("src/lib/collection-command-gateway-telemetry.server", () => ({
  buildCollectionCommandGatewaySafetyIdentifier: (id: string) => id,
  recordCollectionCommandGatewayTelemetry: jest.fn(),
  recordCollectionCommandModeClassifyFallback: (...args: unknown[]) =>
    mockRecordClassifyFallback(...args),
}));

import { collectionCommandModeGenerationFactory } from "src/tests/factories/CollectionCommandModeGeneration.factory";

describe("resolveCollectionCommandInterpretMode", () => {
  let resolveCollectionCommandInterpretMode: typeof import("src/lib/collection-command-mode.server").resolveCollectionCommandInterpretMode;

  beforeEach(async () => {
    jest.resetModules();
    mockGenerateText.mockReset();
    mockRecordClassifyFallback.mockReset();
    ({ resolveCollectionCommandInterpretMode } = await import(
      "src/lib/collection-command-mode.server"
    ));
  });

  it("when heuristics match browse intent, does not call the gateway", async () => {
    const mode = await resolveCollectionCommandInterpretMode(
      "Show me techno from 2018",
    );

    expect(mode).toBe("filter");
    expect(mockGenerateText).not.toHaveBeenCalled();
  });

  it("when heuristics are ambiguous, uses gateway classification", async () => {
    mockGenerateText.mockResolvedValue({
      output: collectionCommandModeGenerationFactory.asSetList(),
      usage: { inputTokens: 1, outputTokens: 2, totalTokens: 3 },
    });

    const mode = await resolveCollectionCommandInterpretMode(
      "Soul and disco records that feel like summer",
      "42",
    );

    expect(mode).toBe("setList");
    expect(mockGenerateText).toHaveBeenCalledTimes(1);
    expect(mockGenerateText).toHaveBeenCalledWith(
      expect.objectContaining({
        telemetry: expect.objectContaining({
          functionId: "collection-command-mode-classify",
        }),
        providerOptions: expect.objectContaining({
          gateway: expect.objectContaining({
            tags: expect.arrayContaining(["feature:collection-ask"]),
            user: "42",
          }),
        }),
      }),
    );
  });

  it("when gateway returns empty output, records classify fallback and defaults to filter", async () => {
    mockGenerateText.mockResolvedValue({
      usage: { inputTokens: 1, outputTokens: 0, totalTokens: 1 },
    } as GenerateTextResult);

    const mode = await resolveCollectionCommandInterpretMode(
      "Soul and disco records that feel like summer",
      "42",
    );

    expect(mode).toBe("filter");
    expect(mockRecordClassifyFallback).toHaveBeenCalledWith({
      reason: "empty_output",
    });
  });
});
