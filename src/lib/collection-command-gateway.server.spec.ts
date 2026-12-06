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

jest.mock("ai", () => ({
  generateText: jest.fn(),
  Output: {
    object: (config: unknown) => config,
  },
}));

const originalEnv = { ...process.env };

beforeEach(() => {
  jest.resetModules();
});

afterEach(() => {
  process.env = { ...originalEnv };
});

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
      safetyIdentifier: "42",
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

  it("when reporting user id exceeds 64 chars, truncates safetyIdentifier", async () => {
    const { buildCollectionCommandGatewayGenerateOptions } = await import(
      "src/lib/collection-command-gateway.server"
    );

    const longId = "x".repeat(80);
    const options = buildCollectionCommandGatewayGenerateOptions({
      operation: "mode-classify",
      modelId: "openai/gpt-4o-mini",
      reportingUserId: longId,
    });

    expect(options.providerOptions?.gateway.user).toBe(longId);
    expect(options.providerOptions?.gateway.safetyIdentifier).toBe(
      "x".repeat(64),
    );
  });
});
