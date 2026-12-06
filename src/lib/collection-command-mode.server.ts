import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import { generateCollectionCommandStructuredOutput } from "src/lib/collection-command-gateway.server";
import { recordCollectionCommandModeClassifyFallback } from "src/lib/collection-command-gateway-telemetry.server";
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
  reportingUserId?: string,
): Promise<CollectionCommandMode | null> => {
  const modelId = resolveCollectionCommandModelId();

  try {
    const { output } = await generateCollectionCommandStructuredOutput({
      operation: "mode-classify",
      modelId,
      system: buildModeClassifierSystemPrompt(),
      prompt,
      schema: collectionCommandModeGenerationSchema,
      ...(reportingUserId ? { reportingUserId } : {}),
    });

    if (!output) {
      recordCollectionCommandModeClassifyFallback({ reason: "empty_output" });
      return null;
    }

    const parsed = parseCollectionCommandModeFromLlm(output);
    if (!parsed) {
      recordCollectionCommandModeClassifyFallback({ reason: "parse_failed" });
      return null;
    }

    return parsed;
  } catch (error) {
    logSanitizedApiRouteFailure(
      "collection-command-mode",
      error,
      "Collection command mode classify failed",
    );
    recordCollectionCommandModeClassifyFallback({ reason: "gateway_error" });
    return null;
  }
};

export const resolveCollectionCommandInterpretMode = async (
  prompt: string,
  reportingUserId?: string,
): Promise<CollectionCommandMode> => {
  const heuristicMode = resolveCollectionCommandHeuristicMode(prompt);
  if (heuristicMode) {
    return heuristicMode;
  }

  const classifiedMode = await classifyCollectionCommandModeWithGateway(
    prompt,
    reportingUserId,
  );
  if (classifiedMode) {
    return classifiedMode;
  }

  return "filter";
};
