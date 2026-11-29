import "server-only";

import {
  COLLECTION_COMMAND_AI_MODEL_ENV,
  DEFAULT_COLLECTION_COMMAND_AI_MODEL,
} from "src/constants/collectionCommand.constants";

export const resolveCollectionCommandModelId = (): string => {
  const configured = process.env[COLLECTION_COMMAND_AI_MODEL_ENV]?.trim();
  if (configured) {
    return configured;
  }

  return DEFAULT_COLLECTION_COMMAND_AI_MODEL;
};
