import { gateway } from "@ai-sdk/gateway";
import { generateText, Output } from "ai";
import {
  COLLECTION_COMMAND_AI_MODEL_ENV,
  DEFAULT_COLLECTION_COMMAND_AI_MODEL,
} from "src/constants/collectionCommand.constants";
import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";
import {
  buildCollectionCommandSetListGenerationSchema,
  type CollectionCommandSetListRecommendation,
} from "src/lib/validation/collectionCommandSetList.schemas";
import {
  formatCollectionCommandSetListPickBoundsForPrompt,
  resolveCollectionCommandSetListPickBounds,
} from "src/utils/collectionCommandSetListPickBounds";
import {
  formatSetListStyleConstraintsForPrompt,
  parseCollectionCommandSetListFromLlm,
} from "src/utils/collectionCommandSetListRecommendation";
import { buildCollectionCommandSetListStyleConstraints } from "src/utils/collectionCommandSetListStyleConstraints";
import { formatSetListCatalogForModel } from "src/utils/formatSetListCatalogForModel";
import { narrowCollectionCommandSetListCandidates } from "src/utils/narrowCollectionCommandSetListCandidates";

const resolveCollectionCommandModelId = (): string | null => {
  const configured = process.env[COLLECTION_COMMAND_AI_MODEL_ENV]?.trim();
  if (configured) {
    return configured;
  }

  return DEFAULT_COLLECTION_COMMAND_AI_MODEL;
};

const buildSetListSystemPrompt = (pickMin: number, pickMax: number): string =>
  [
    "You recommend an ordered DJ/listening set from the user's vinyl collection.",
    "Each collection line is one release they own (album, EP, or single): releaseId, artist, title, year, genres, styles, formats, labels, collection rating, and date added.",
    "Return picks using releaseId only; the app reuses those ids for preview and cover art.",
    "Choose using the full collection metadata and the user brief.",
    "Each pick must use a releaseId from the collection listing text only.",
    `Return between ${pickMin} and ${pickMax} releases in picks (never fewer than ${pickMin}).`,
    "Order picks by position (1 = first record played). role on each pick: exactly one of open, ramp, peak, pivot, close (single word, no variants).",
    "Role placement: position 1 must be open; only the final position may be close; never use close on middle picks (use ramp or pivot for energy shifts). Use at most one peak, never on position 1 or the final position.",
    "Honor venue, crowd, mood, and progression from the user prompt.",
    "Default: most picks share the brief's dominant sound; vary artists and era within it. When Style rules name accent tags, treat them as short detours (see those rules), not a second half of the set.",
    "Avoid claiming ramp or build roles toward a style tag unless the immediate next pick also carries that tag.",
    "For DJ/electronic briefs: only electronic and dance music — never rock, folk, americana, country, punk, or metal.",
    "When the collection cannot satisfy the brief, still pick the closest fit and explain gaps in confidenceNotes.",
    "Copy: plain notes — short phrases, no marketing tone, no hedging (avoid align, maintain, elevate, engaging, rich texture).",
    "rationale: one terse phrase for why this release fits its role (under 60 characters). Say album or release, not track, unless naming a specific cut on that release.",
    "arcSummary: one short phrase for the overall arc (under 80 characters), not a paragraph.",
    "confidenceNotes: empty string when the brief is satisfied; otherwise one short caveat.",
    "suggestedCrateName: short name for saving the set (max 40 chars).",
    "Return only schema fields.",
  ].join(" ");

export const recommendCollectionCommandSetList = async ({
  prompt,
  candidates,
  collectionStyleTags,
}: {
  prompt: string;
  candidates: readonly CollectionCommandSetListCandidate[];
  collectionStyleTags?: readonly string[];
}): Promise<CollectionCommandSetListRecommendation | null> => {
  const modelId = resolveCollectionCommandModelId();
  if (!modelId) {
    return null;
  }

  try {
    const styleConstraints = buildCollectionCommandSetListStyleConstraints({
      prompt,
      candidates,
      ...(collectionStyleTags?.length
        ? { facetStyleTags: collectionStyleTags }
        : {}),
    });
    const narrowedCandidates = narrowCollectionCommandSetListCandidates({
      candidates,
      constraints: styleConstraints,
    });
    const pickBounds = resolveCollectionCommandSetListPickBounds(prompt);
    const catalogForModel =
      narrowedCandidates.length >= pickBounds.pickMin
        ? narrowedCandidates
        : candidates;
    const styleRules = formatSetListStyleConstraintsForPrompt(styleConstraints);
    const pickRules =
      formatCollectionCommandSetListPickBoundsForPrompt(pickBounds);
    const generationSchema = buildCollectionCommandSetListGenerationSchema(
      pickBounds.pickMin,
      pickBounds.pickMax,
    );

    const runGeneration = async (extraPrompt = "") => {
      const { output } = await generateText({
        model: gateway(modelId),
        system: buildSetListSystemPrompt(
          pickBounds.pickMin,
          pickBounds.pickMax,
        ),
        prompt: [
          `User brief:\n${prompt}`,
          `\nPick count:\n${pickRules}`,
          extraPrompt.length > 0 ? `\n${extraPrompt}` : "",
          styleRules.length > 0 ? `\nStyle rules:\n${styleRules}` : "",
          `\nCollection:\n${formatSetListCatalogForModel(catalogForModel)}`,
        ].join(""),
        output: Output.object({
          schema: generationSchema,
        }),
      });

      if (!output) {
        return null;
      }

      return parseCollectionCommandSetListFromLlm({
        output,
        candidates,
        constraints: styleConstraints,
        pickMin: pickBounds.pickMin,
        pickMax: pickBounds.pickMax,
      });
    };

    const firstPass = await runGeneration();
    if (firstPass) {
      return firstPass;
    }

    return runGeneration(
      `REQUIRED: The picks array must list at least ${pickBounds.pickMin} distinct releases from the collection listing.`,
    );
  } catch (error) {
    logSanitizedApiRouteFailure(
      "collection-command-set-list",
      error,
      "Collection command set list recommend failed",
    );
    return null;
  }
};
