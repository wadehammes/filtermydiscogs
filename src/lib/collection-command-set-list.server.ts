import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import { generateCollectionCommandStructuredOutput } from "src/lib/collection-command-gateway.server";
import { resolveCollectionCommandSetListModelId } from "src/lib/collection-command-model-id.server";
import { logCollectionCommandSetListGatewayContext } from "src/lib/logCollectionCommandSetListGatewayContext.server";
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

const buildSetListSystemPrompt = (pickMin: number, pickMax: number): string =>
  [
    "You recommend an ordered DJ/listening set from the user's vinyl collection.",
    "Each collection line is one release they own: releaseId, artist, title, year, genres, styles, format, label, collection rating.",
    "Return picks using releaseId only; the app reuses those ids for preview and cover art.",
    "Choose using the collection listing metadata and the user brief.",
    "Each pick must use a releaseId from the collection listing text only.",
    `Return between ${pickMin} and ${pickMax} releases in picks (never fewer than ${pickMin}).`,
    "Order picks by position (1 = first record played). role on each pick: exactly one of open, ramp, peak, pivot, close (single word, no variants).",
    "role is the release's energy slot in the set arc, not its Discogs genre or style — match mood and tags from the user brief when choosing releases; use pivot/ramp for energy shifts, not to label genre.",
    "When brief fit and arc storytelling conflict, prefer brief fit.",
    "When the brief names a mood or style (ambient, downtempo, deep house, etc.), only pick releases whose collection styles or genres match that brief; do not substitute unrelated electronic or dance picks.",
    "Role placement: position 1 must be open; only the final position may be close; never use close on middle picks (use ramp or pivot for energy shifts). Use at most one peak, never on position 1 or the final position.",
    "Honor venue, crowd, mood, and progression from the user prompt; follow Style rules when present for dominant sound, accents, and electronic-only sets.",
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
  reportingUserId,
}: {
  prompt: string;
  candidates: readonly CollectionCommandSetListCandidate[];
  collectionStyleTags?: readonly string[];
  reportingUserId?: string;
}): Promise<CollectionCommandSetListRecommendation | null> => {
  const modelId = resolveCollectionCommandSetListModelId();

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
    const catalogText = formatSetListCatalogForModel(catalogForModel);

    logCollectionCommandSetListGatewayContext({
      catalogRowCount: catalogForModel.length,
      catalogCharCount: catalogText.length,
      narrowedForListing: narrowedCandidates.length >= pickBounds.pickMin,
      pickMin: pickBounds.pickMin,
      pickMax: pickBounds.pickMax,
      styleRuleCharCount: styleRules.length,
    });

    const runGeneration = async (extraPrompt = "") => {
      const { output } = await generateCollectionCommandStructuredOutput({
        operation: "set-list",
        modelId,
        system: buildSetListSystemPrompt(
          pickBounds.pickMin,
          pickBounds.pickMax,
        ),
        prompt: [
          `User brief:\n${prompt}`,
          `\nPick count:\n${pickRules}`,
          extraPrompt.length > 0 ? `\n${extraPrompt}` : "",
          styleRules.length > 0 ? `\nStyle rules:\n${styleRules}` : "",
          `\nCollection:\n${catalogText}`,
        ].join(""),
        schema: generationSchema,
        ...(reportingUserId ? { reportingUserId } : {}),
      });

      if (!output) {
        return null;
      }

      return parseCollectionCommandSetListFromLlm({
        output,
        candidates: catalogForModel,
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
