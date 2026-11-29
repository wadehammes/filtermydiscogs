import { gateway } from "@ai-sdk/gateway";
import { generateText, Output } from "ai";
import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import { resolveCollectionCommandModelId } from "src/lib/collection-command-model-id.server";
import {
  type CollectionCommandMode,
  collectionCommandModeGenerationSchema,
  parseCollectionCommandModeFromLlm,
} from "src/lib/validation/collectionCommandMode.schemas";
import { resolveCollectionCommandHeuristicMode } from "src/utils/collectionCommandInterpretMode";

const buildModeClassifierSystemPrompt = (): string =>
  [
    "You classify user prompts for a Discogs vinyl collection command palette.",
    'Return mode "filter" when the user wants to browse, narrow, sort, or save a filtered view of their collection (e.g. show me, find, years, styles, excluding, save view, crate all matches).',
    'Return mode "setList" when the user wants a curated ordered set for an event or listening arc (DJing, party, venue, crowd, mood, warm-up, peak, progression, what to play, cocktail hour, dinner, background set).',
    "If both apply, prefer setList when the user describes how to play records in order or energy over time.",
    "confidenceNotes: brief caveat when ambiguous; otherwise empty string.",
  ].join(" ");

const classifyCollectionCommandModeWithGateway = async (
  prompt: string,
): Promise<CollectionCommandMode | null> => {
  const modelId = resolveCollectionCommandModelId();

  try {
    const { output } = await generateText({
      model: gateway(modelId),
      system: buildModeClassifierSystemPrompt(),
      prompt,
      output: Output.object({
        schema: collectionCommandModeGenerationSchema,
      }),
    });

    if (!output) {
      return null;
    }

    return parseCollectionCommandModeFromLlm(output);
  } catch (error) {
    logSanitizedApiRouteFailure(
      "collection-command-mode",
      error,
      "Collection command mode classify failed",
    );
    return null;
  }
};

export const resolveCollectionCommandInterpretMode = async (
  prompt: string,
): Promise<CollectionCommandMode> => {
  const heuristicMode = resolveCollectionCommandHeuristicMode(prompt);
  if (heuristicMode) {
    return heuristicMode;
  }

  const classifiedMode = await classifyCollectionCommandModeWithGateway(prompt);
  if (classifiedMode) {
    return classifiedMode;
  }

  return "filter";
};
