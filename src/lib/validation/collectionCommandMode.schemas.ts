import { z } from "zod";

export const collectionCommandModeValues = ["filter", "setList"] as const;

export type CollectionCommandMode =
  (typeof collectionCommandModeValues)[number];

export const collectionCommandModeGenerationSchema = z.object({
  mode: z.enum(collectionCommandModeValues),
  confidenceNotes: z.string().max(120),
});

export const parseCollectionCommandModeFromLlm = (
  output: unknown,
): CollectionCommandMode | null => {
  const parsed = collectionCommandModeGenerationSchema.safeParse(output);
  return parsed.success ? parsed.data.mode : null;
};
