import "server-only";

import type { CollectionCommandFeedback } from "@prisma/client";
import { resolveCollectionCommandModelId } from "src/lib/collection-command-model-id.server";
import { prisma } from "src/lib/db";
import {
  COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION,
  type CollectionCommandFeedbackBody,
  collectionCommandFeedbackFilterSnapshotSchema,
  collectionCommandFeedbackSetListSnapshotSchema,
} from "src/lib/validation/collectionCommandFeedback.schemas";
import { definedProps } from "src/utils/definedProps";

const parseOutputSnapshot = (body: CollectionCommandFeedbackBody) => {
  if (body.mode === "filter") {
    return collectionCommandFeedbackFilterSnapshotSchema.parse(
      body.outputSnapshot,
    );
  }

  return collectionCommandFeedbackSetListSnapshotSchema.parse(
    body.outputSnapshot,
  );
};

export const createCollectionCommandFeedback = async ({
  discogsUserId,
  body,
}: {
  discogsUserId: number;
  body: CollectionCommandFeedbackBody;
}): Promise<CollectionCommandFeedback> => {
  const outputSnapshot = parseOutputSnapshot(body);
  const trimmedDetails = body.details?.trim();

  return prisma.collectionCommandFeedback.create({
    data: {
      user_id: discogsUserId,
      mode: body.mode,
      category: body.category,
      prompt: body.prompt.trim(),
      model_id: resolveCollectionCommandModelId(),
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
