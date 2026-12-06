import "server-only";

import {
  COLLECTION_COMMAND_AI_MODEL_ENV,
  COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV,
  COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV,
  COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV,
  type CollectionCommandGatewayOperation,
  DEFAULT_COLLECTION_COMMAND_AI_MODEL,
  DEFAULT_COLLECTION_COMMAND_SET_LIST_AI_MODEL,
} from "src/constants/collectionCommand.constants";

const parseCommaSeparatedGatewayModelList = (
  configuredFallbacks: string | undefined,
): readonly string[] => {
  if (!configuredFallbacks?.trim()) {
    return [];
  }

  return configuredFallbacks
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
};

let cachedSharedModelFallbacks: readonly string[] | undefined;
let cachedSetListModelFallbacks: readonly string[] | undefined;

const readGatewayModelFallbacks = (envVarName: string): readonly string[] =>
  parseCommaSeparatedGatewayModelList(process.env[envVarName]);

export const resolveCollectionCommandGatewayModelFallbacks = (
  operation: CollectionCommandGatewayOperation,
): readonly string[] => {
  if (process.env.NODE_ENV === "test") {
    return operation === "set-list"
      ? readGatewayModelFallbacks(
          COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV,
        )
      : readGatewayModelFallbacks(COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV);
  }

  if (operation === "set-list") {
    cachedSetListModelFallbacks ??= readGatewayModelFallbacks(
      COLLECTION_COMMAND_SET_LIST_AI_MODEL_FALLBACKS_ENV,
    );
    return cachedSetListModelFallbacks;
  }

  cachedSharedModelFallbacks ??= readGatewayModelFallbacks(
    COLLECTION_COMMAND_AI_MODEL_FALLBACKS_ENV,
  );
  return cachedSharedModelFallbacks;
};

export const resolveCollectionCommandModelId = (): string => {
  const configured = process.env[COLLECTION_COMMAND_AI_MODEL_ENV]?.trim();
  if (configured) {
    return configured;
  }

  return DEFAULT_COLLECTION_COMMAND_AI_MODEL;
};

export const resolveCollectionCommandSetListModelId = (): string => {
  const setListConfigured =
    process.env[COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV]?.trim();
  if (setListConfigured) {
    return setListConfigured;
  }

  const sharedConfigured = process.env[COLLECTION_COMMAND_AI_MODEL_ENV]?.trim();
  if (sharedConfigured) {
    return sharedConfigured;
  }

  return DEFAULT_COLLECTION_COMMAND_SET_LIST_AI_MODEL;
};
