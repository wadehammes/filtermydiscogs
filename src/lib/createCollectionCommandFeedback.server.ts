import "server-only";

import {
  resolveCollectionCommandModelId,
  resolveCollectionCommandSetListModelId,
} from "src/lib/collection-command-model-id.server";
import { orm, toOrmJson } from "src/lib/db";
import {
  COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
  type CollectionCommandFeedbackBody,
  type CollectionCommandFeedbackOutputSnapshot,
} from "src/lib/validation/collectionCommandFeedback.schemas";
import type { Models } from "src/prisma/contract.d";
import { definedProps } from "src/utils/definedProps";

export const createCollectionCommandFeedback = async ({
  discogsUserId,
  body,
  outputSnapshot,
}: {
  discogsUserId: number;
  body: CollectionCommandFeedbackBody;
  outputSnapshot: CollectionCommandFeedbackOutputSnapshot;
}): Promise<Omit<Models.public_CollectionCommandFeedback, "user">> => {
  const trimmedDetails = body.details?.trim();

  return orm.CollectionCommandFeedback.create({
    userId: discogsUserId,
    mode: body.mode,
    category: body.category,
    prompt: body.prompt.trim(),
    modelId:
      body.mode === "setList"
        ? resolveCollectionCommandSetListModelId()
        : resolveCollectionCommandModelId(),
    outputSnapshotVersion: COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
    outputSnapshot: toOrmJson(outputSnapshot),
    ...definedProps({
      releaseId: body.reportedPick?.releaseId,
      pickPosition: body.reportedPick?.position,
      pickRole: body.reportedPick?.role,
      pickRationale: body.reportedPick?.rationale,
      details: trimmedDetails || undefined,
    }),
  });
};
