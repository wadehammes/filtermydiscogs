import "server-only";

import { COLLECTION_COMMAND_SET_LIST_DEBUG_ENV } from "src/constants/collectionCommandSetList.constants";

export type CollectionCommandSetListGatewayContextLog = {
  catalogRowCount: number;
  catalogCharCount: number;
  narrowedForListing: boolean;
  pickMin: number;
  pickMax: number;
  styleRuleCharCount: number;
};

const isSetListDebugLoggingEnabled = (): boolean =>
  process.env[COLLECTION_COMMAND_SET_LIST_DEBUG_ENV] === "1" ||
  process.env.NODE_ENV === "development";

export const logCollectionCommandSetListGatewayContext = (
  context: CollectionCommandSetListGatewayContextLog,
): void => {
  if (!isSetListDebugLoggingEnabled()) {
    return;
  }

  console.info(
    "[collection-command-set-list]",
    JSON.stringify({ type: "gateway_context", ...context }),
  );
};
