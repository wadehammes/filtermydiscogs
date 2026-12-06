import { createHash } from "node:crypto";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV,
  COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV,
} from "src/constants/collectionCommand.constants";

jest.mock("@ai-sdk/gateway", () => ({
  gateway: (modelId: string) => `gateway:${modelId}`,
}));

type MockGenerateTextResult = {
  output: unknown;
  usage: { inputTokens: number; outputTokens: number; totalTokens: number };
};

const mockGenerateText =
  jest.fn<(options?: unknown) => Promise<MockGenerateTextResult>>();

jest.mock("ai", () => ({
  generateText: (options: unknown) => mockGenerateText(options),
  Output: {
    object: (config: unknown) => config,
  },
}));

const mockRecordGatewayTelemetry = jest.fn();

jest.mock("src/lib/collection-command-gateway-telemetry.server", () => ({
  buildCollectionCommandGatewaySafetyIdentifier: (reportingUserId: string) =>
    createHash("sha256").update(reportingUserId, "utf8").digest("hex"),
  recordCollectionCommandGatewayTelemetry: (...args: unknown[]) =>
    mockRecordGatewayTelemetry(...args),
}));

const originalEnv = { ...process.env };

beforeEach(() => {
  jest.resetModules();
  mockGenerateText.mockReset();
  mockRecordGatewayTelemetry.mockReset();
});

afterEach(() => {
  process.env = { ...originalEnv };
});

const expectedSafetyIdentifier = (reportingUserId: string): string =>
  createHash("sha256").update(reportingUserId, "utf8").digest("hex");

describe("collection-command-gateway.server", () => {
  it("when fallback env is unset, returns telemetry and reporting tags without model fallbacks", async () => {
    delete process.env[COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV];

    const { buildCollectionCommandGatewayGenerateOptions } = await import(
      "src/lib/collection-command-gateway.server"
    );

    const options = buildCollectionCommandGatewayGenerateOptions({
      operation: "filter-interpret",
      modelId: "openai/gpt-4o-mini",
      reportingUserId: "42",
    });

    expect(options.model).toBe("gateway:openai/gpt-4o-mini");
    expect(options.telemetry.functionId).toBe(
      "collection-command-filter-interpret",
    );
    expect(options.providerOptions?.gateway).toEqual({
      tags: ["feature:collection-ask", "collection-ask:filter"],
      user: "42",
      safetyIdentifier: expectedSafetyIdentifier("42"),
    });
    expect(options.providerOptions?.gateway).not.toHaveProperty("models");
  });

  it("when fallback env lists models, passes gateway model fallbacks for set-list", async () => {
    process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV] =
      "google/gemini-2.5-flash, anthropic/claude-sonnet-4.5";

    const { buildCollectionCommandGatewayGenerateOptions } = await import(
      "src/lib/collection-command-gateway.server"
    );

    const options = buildCollectionCommandGatewayGenerateOptions({
      operation: "set-list",
      modelId: "openai/gpt-4.1-mini",
    });

    expect(options.providerOptions?.gateway.models).toEqual([
      "google/gemini-2.5-flash",
      "anthropic/claude-sonnet-4.5",
    ]);
    expect(options.telemetry.functionId).toBe("collection-command-set-list");
  });

  it("when generateStructuredOutput succeeds, records gateway telemetry with usage", async () => {
    mockGenerateText.mockResolvedValue({
      output: { mode: "filter" },
      usage: { inputTokens: 5, outputTokens: 15, totalTokens: 20 },
    });

    const { generateCollectionCommandStructuredOutput } = await import(
      "src/lib/collection-command-gateway.server"
    );

    await generateCollectionCommandStructuredOutput({
      operation: "mode-classify",
      modelId: "openai/gpt-4o-mini",
      system: "sys",
      prompt: "prompt",
      schema: {} as never,
    });

    expect(mockGenerateText).toHaveBeenCalledWith(
      expect.objectContaining({
        telemetry: expect.objectContaining({
          functionId: "collection-command-mode-classify",
        }),
        providerOptions: expect.objectContaining({
          gateway: expect.objectContaining({
            tags: ["feature:collection-ask", "collection-ask:mode-classify"],
          }),
        }),
      }),
    );
    expect(mockRecordGatewayTelemetry).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: "mode-classify",
        usage: { inputTokens: 5, outputTokens: 15, totalTokens: 20 },
      }),
    );
  });
});
