import { COLLECTION_COMMAND_PROMPT_MAX_LENGTH } from "src/constants/collectionCommand.constants";
import { collectionCommandIntentSchema } from "src/lib/validation/collectionCommand.schemas";
import { collectionCommandSetListRecommendationSchema } from "src/lib/validation/collectionCommandSetList.schemas";
import { COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_VALUES } from "src/lib/validation/collectionCommandSetListPickReport.schemas";
import { COLLECTION_COMMAND_USER_REPORT_CATEGORY_VALUES } from "src/lib/validation/collectionCommandUserReport.schemas";
import { z } from "zod";

export const COLLECTION_COMMAND_FEEDBACK_CATEGORY_VALUES = [
  ...COLLECTION_COMMAND_USER_REPORT_CATEGORY_VALUES,
  ...COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_VALUES,
] as const;

const COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_SET = new Set<string>(
  COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_VALUES,
);

export const COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION = 1;

const collectionCommandFeedbackPreviewFactSchema = z.object({
  label: z.string().max(80),
  value: z.string().max(200),
});

export const collectionCommandFeedbackFilterSnapshotSchema = z.object({
  version: z.literal(COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION),
  matchCount: z.number().int().min(0),
  facts: z.array(collectionCommandFeedbackPreviewFactSchema).max(32),
  intent: collectionCommandIntentSchema.optional(),
});

export const collectionCommandFeedbackSetListSnapshotSchema = z.object({
  version: z.literal(COLLECTION_COMMAND_FEEDBACK_OUTPUT_SNAPSHOT_VERSION),
  setList: collectionCommandSetListRecommendationSchema,
});

export type CollectionCommandFeedbackFilterSnapshot = z.infer<
  typeof collectionCommandFeedbackFilterSnapshotSchema
>;

export type CollectionCommandFeedbackSetListSnapshot = z.infer<
  typeof collectionCommandFeedbackSetListSnapshotSchema
>;

export type CollectionCommandFeedbackOutputSnapshot =
  | CollectionCommandFeedbackFilterSnapshot
  | CollectionCommandFeedbackSetListSnapshot;

export const collectionCommandFeedbackReportedPickSchema = z.object({
  releaseId: z.number().int().positive(),
  position: z.number().int().positive(),
  role: z.string().max(40),
  rationale: z.string().max(120),
  artist: z.string().max(200).optional(),
  title: z.string().max(200).optional(),
});

export const collectionCommandFeedbackBodySchema = z
  .object({
    category: z.enum(COLLECTION_COMMAND_FEEDBACK_CATEGORY_VALUES),
    prompt: z.string().trim().min(1).max(COLLECTION_COMMAND_PROMPT_MAX_LENGTH),
    mode: z.enum(["filter", "setList"]),
    outputSnapshot: z.unknown(),
    details: z.string().max(500).optional(),
    reportedPick: collectionCommandFeedbackReportedPickSchema.optional(),
  })
  .superRefine((body, context) => {
    const snapshotSchema =
      body.mode === "filter"
        ? collectionCommandFeedbackFilterSnapshotSchema
        : collectionCommandFeedbackSetListSnapshotSchema;

    const parsedSnapshot = snapshotSchema.safeParse(body.outputSnapshot);
    if (!parsedSnapshot.success) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid output snapshot for mode",
        path: ["outputSnapshot"],
      });
      return;
    }

    const isPickCategory =
      COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_SET.has(body.category);

    if (isPickCategory && !body.reportedPick) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pick reports require reportedPick",
        path: ["reportedPick"],
      });
    }

    if (!isPickCategory && body.reportedPick) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Command reports cannot include reportedPick",
        path: ["reportedPick"],
      });
    }

    if (
      body.mode === "setList" &&
      body.reportedPick &&
      parsedSnapshot.success
    ) {
      const reportedPick = body.reportedPick;
      const setListSnapshot =
        parsedSnapshot.data as CollectionCommandFeedbackSetListSnapshot;
      const pickMatches = setListSnapshot.setList.picks.some(
        (pick) =>
          pick.releaseId === reportedPick.releaseId &&
          pick.position === reportedPick.position,
      );
      if (!pickMatches) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Reported pick does not match set list output",
          path: ["reportedPick"],
        });
      }
    }
  });

export type CollectionCommandFeedbackBody = z.infer<
  typeof collectionCommandFeedbackBodySchema
>;

export const parseCollectionCommandFeedbackOutputSnapshot = (
  body: Pick<CollectionCommandFeedbackBody, "mode" | "outputSnapshot">,
): CollectionCommandFeedbackOutputSnapshot => {
  if (body.mode === "filter") {
    return collectionCommandFeedbackFilterSnapshotSchema.parse(
      body.outputSnapshot,
    );
  }

  return collectionCommandFeedbackSetListSnapshotSchema.parse(
    body.outputSnapshot,
  );
};
