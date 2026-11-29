import "server-only";

import type { CollectionCommandFeedback } from "@prisma/client";
import {
  resolveCollectionCommandModelId,
  resolveCollectionCommandSetListModelId,
} from "src/lib/collection-command-model-id.server";
import { prisma } from "src/lib/db";
import {
  COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
  type CollectionCommandFeedbackBody,
  type CollectionCommandFeedbackOutputSnapshot,
} from "src/lib/validation/collectionCommandFeedback.schemas";
import { definedProps } from "src/utils/definedProps";

export const createCollectionCommandFeedback = async ({
  discogsUserId,
  body,
  outputSnapshot,
}: {
  discogsUserId: number;
  body: CollectionCommandFeedbackBody;
  outputSnapshot: CollectionCommandFeedbackOutputSnapshot;
}): Promise<CollectionCommandFeedback> => {
  const trimmedDetails = body.details?.trim();

  return prisma.collectionCommandFeedback.create({
    data: {
      user_id: discogsUserId,
      mode: body.mode,
      category: body.category,
      prompt: body.prompt.trim(),
      model_id:
        body.mode === "setList"
          ? resolveCollectionCommandSetListModelId()
          : resolveCollectionCommandModelId(),
      output_snapshot_version:
        COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
      output_snapshot: outputSnapshot,
      ...definedProps({
        release_id: body.reportedPick?.releaseId,
        pick_position: body.reportedPick?.position,
        pick_role: body.reportedPick?.role,
        pick_rationale: body.reportedPick?.rationale,
        details: trimmedDetails || undefined,
      }),
    },
  });
};
