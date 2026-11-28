import {
  COLLECTION_COMMAND_SET_LIST_PICK_FLOOR,
  COLLECTION_COMMAND_SET_LIST_PICK_MAX,
} from "src/constants/collectionCommandSetList.constants";
import { COLLECTION_COMMAND_SET_LIST_ROLES } from "src/utils/collectionCommandSetListRole";
import { z } from "zod";

export const collectionCommandSetListCandidateSchema = z.object({
  releaseId: z.number().int().positive(),
  artist: z.string().max(200),
  title: z.string().max(200),
  year: z.number().int().min(0),
  styles: z.array(z.string().max(80)).max(12),
  genres: z.array(z.string().max(80)).max(8),
  formats: z.array(z.string().max(120)).max(6),
  labels: z.array(z.string().max(120)).max(4),
  rating: z.number().int().min(0).max(5),
  dateAdded: z.string().max(32),
});

export const collectionCommandSetListStyleTagsBodySchema = z
  .array(z.string().max(80))
  .max(500)
  .optional();

export type CollectionCommandSetListCandidate = z.infer<
  typeof collectionCommandSetListCandidateSchema
>;

export const collectionCommandSetListCandidatesBodySchema = z
  .array(collectionCommandSetListCandidateSchema)
  .max(300)
  .optional();

const setListPickGenerationSchema = z.object({
  releaseId: z.number().int(),
  position: z.number().int(),
  role: z.enum(COLLECTION_COMMAND_SET_LIST_ROLES),
  rationale: z.string().max(120),
});

export const collectionCommandSetListGenerationSchema = z.object({
  setTitle: z.string().max(80),
  arcSummary: z.string().max(200),
  suggestedCrateName: z.string().max(40),
  confidenceNotes: z.string().max(240),
  picks: z.array(setListPickGenerationSchema),
});

export const buildCollectionCommandSetListGenerationSchema = (
  pickMin: number,
  pickMax: number = COLLECTION_COMMAND_SET_LIST_PICK_MAX,
): typeof collectionCommandSetListGenerationSchema => {
  const enforcedPickMin = Math.max(
    pickMin,
    COLLECTION_COMMAND_SET_LIST_PICK_FLOOR,
  );
  const enforcedPickMax = Math.max(
    Math.min(pickMax, COLLECTION_COMMAND_SET_LIST_PICK_MAX),
    enforcedPickMin,
  );

  return collectionCommandSetListGenerationSchema.extend({
    picks: z
      .array(setListPickGenerationSchema)
      .min(enforcedPickMin)
      .max(enforcedPickMax),
  });
};

const setListPickSchema = z.object({
  releaseId: z.number().int().positive(),
  position: z.number().int().positive(),
  role: z.enum(COLLECTION_COMMAND_SET_LIST_ROLES),
  rationale: z.string().max(120),
});

export const collectionCommandSetListRecommendationSchema = z.object({
  setTitle: z.string().max(80),
  arcSummary: z.string().max(200),
  suggestedCrateName: z.string().max(40),
  confidenceNotes: z.string().max(240).optional(),
  picks: z
    .array(setListPickSchema)
    .min(COLLECTION_COMMAND_SET_LIST_PICK_FLOOR)
    .max(COLLECTION_COMMAND_SET_LIST_PICK_MAX),
});

export type CollectionCommandSetListRecommendation = z.infer<
  typeof collectionCommandSetListRecommendationSchema
>;
