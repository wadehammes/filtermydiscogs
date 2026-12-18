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
  COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV,
  COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV,
  COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV,
  DEFAULT_COLLECTION_COMMAND_AI_MODEL,
  DEFAULT_COLLECTION_COMMAND_SET_LIST_AI_MODEL,
} from "src/constants/collectionCommand.constants";

const originalEnv = { ...process.env };

beforeEach(() => {
  jest.resetModules();
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("collection-command-model-id.server", () => {
  it("resolves filter model from COLLECTION_COMMAND_AI_MODEL when set", async () => {
    process.env[COLLECTION_COMMAND_AI_MODEL_ENV] = "openai/gpt-4.1";

    const { resolveCollectionCommandModelId } = await import(
      "src/lib/collection-command-model-id.server"
    );

    expect(resolveCollectionCommandModelId()).toBe("openai/gpt-4.1");
  });

  it("resolves filter model to gpt-4o-mini when unset", async () => {
    delete process.env[COLLECTION_COMMAND_AI_MODEL_ENV];

    const { resolveCollectionCommandModelId } = await import(
      "src/lib/collection-command-model-id.server"
    );

    expect(resolveCollectionCommandModelId()).toBe(
      DEFAULT_COLLECTION_COMMAND_AI_MODEL,
    );
  });

  it("resolves set-list model from COLLECTION_COMMAND_SET_LIST_AI_MODEL when set", async () => {
    process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV] = "openai/gpt-4.1";

    const { resolveCollectionCommandSetListModelId } = await import(
      "src/lib/collection-command-model-id.server"
    );

    expect(resolveCollectionCommandSetListModelId()).toBe("openai/gpt-4.1");
  });

  it("falls back set-list model to COLLECTION_COMMAND_AI_MODEL when set-list env unset", async () => {
    delete process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV];
    process.env[COLLECTION_COMMAND_AI_MODEL_ENV] = "openai/custom-model";

    const { resolveCollectionCommandSetListModelId } = await import(
      "src/lib/collection-command-model-id.server"
    );

    expect(resolveCollectionCommandSetListModelId()).toBe(
      "openai/custom-model",
    );
  });

  it("resolves set-list model to gpt-4.1-mini when both env vars unset", async () => {
    delete process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV];
    delete process.env[COLLECTION_COMMAND_AI_MODEL_ENV];

    const { resolveCollectionCommandSetListModelId } = await import(
      "src/lib/collection-command-model-id.server"
    );

    expect(resolveCollectionCommandSetListModelId()).toBe(
      DEFAULT_COLLECTION_COMMAND_SET_LIST_AI_MODEL,
    );
  });

  it("when set-list fallback env is set, resolves comma-separated gateway model fallbacks", async () => {
    delete process.env[COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV];
    process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV] =
      "google/gemini-2.5-flash, anthropic/claude-sonnet-4.6";

    const { resolveCollectionCommandGatewayModelFallbacks } = await import(
      "src/lib/collection-command-model-id.server"
    );

    expect(resolveCollectionCommandGatewayModelFallbacks("set-list")).toEqual([
      "google/gemini-2.5-flash",
      "anthropic/claude-sonnet-4.6",
    ]);
    expect(
      resolveCollectionCommandGatewayModelFallbacks("filter-interpret"),
    ).toEqual([]);
  });

  it("when shared fallback env is set, resolves filter and mode classify fallbacks", async () => {
    delete process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV];
    process.env[COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV] =
      "google/gemini-2.5-flash";

    const { resolveCollectionCommandGatewayModelFallbacks } = await import(
      "src/lib/collection-command-model-id.server"
    );

    expect(
      resolveCollectionCommandGatewayModelFallbacks("mode-classify"),
    ).toEqual(["google/gemini-2.5-flash"]);
  });
});
