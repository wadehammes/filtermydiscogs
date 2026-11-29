import "server-only";

import {
  COLLECTION_COMMAND_AI_MODEL_ENV,
  COLLECTION_COMMAND_SET_LIST_AI_MODEL_ENV,
  DEFAULT_COLLECTION_COMMAND_AI_MODEL,
  DEFAULT_COLLECTION_COMMAND_SET_LIST_AI_MODEL,
} from "src/constants/collectionCommand.constants";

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
