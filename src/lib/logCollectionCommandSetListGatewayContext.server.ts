import "server-only";

import { COLLECTION_COMMAND_SET_LIST_DEBUG_ENV } from "src/constants/collectionCommandSetList.constants";
import { isCollectionCommandEnvDebugEnabled } from "src/lib/collection-command-env-debug.server";

export type CollectionCommandSetListGatewayContextLog = {
  catalogRowCount: number;
  catalogCharCount: number;
  narrowedForListing: boolean;
  pickMin: number;
  pickMax: number;
  styleRuleCharCount: number;
};

export const logCollectionCommandSetListGatewayContext = (
  context: CollectionCommandSetListGatewayContextLog,
): void => {
  if (
    !isCollectionCommandEnvDebugEnabled(COLLECTION_COMMAND_SET_LIST_DEBUG_ENV)
  ) {
    return;
  }

  console.info(
    "[collection-command-set-list]",
    JSON.stringify({ type: "gateway_context", ...context }),
  );
};
