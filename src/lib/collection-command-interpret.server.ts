import { COLLECTION_COMMAND_GATEWAY_KEY_ENV } from "src/constants/collectionCommand.constants";
import { logSanitizedApiRouteFailure } from "src/lib/api-helpers";
import { generateCollectionCommandStructuredOutput } from "src/lib/collection-command-gateway.server";
import { resolveCollectionCommandInterpretMode } from "src/lib/collection-command-mode.server";
import { resolveCollectionCommandModelId } from "src/lib/collection-command-model-id.server";
import { recommendCollectionCommandSetList } from "src/lib/collection-command-set-list.server";
import {
  type CollectionCommandIntent,
  collectionCommandIntentGenerationSchema,
  parseCollectionCommandIntentFromLlm,
} from "src/lib/validation/collectionCommand.schemas";
import type {
  CollectionCommandSetListCandidate,
  CollectionCommandSetListRecommendation,
} from "src/lib/validation/collectionCommandSetList.schemas";
import { formatCollectionCommandFilterFacetSystemLines } from "src/utils/collectionCommandFilterInterpretFacets";
import { applyCollectionCommandPromptRules } from "src/utils/collectionCommandPromptRules";
import { resolveCollectionCommandSetListPickBounds } from "src/utils/collectionCommandSetListPickBounds";

export type InterpretCollectionCommandFilterSuccess = {
  mode: "filter";
  intent: CollectionCommandIntent;
};

export type InterpretCollectionCommandSetListSuccess = {
  mode: "setList";
  setList: CollectionCommandSetListRecommendation;
};

export type InterpretCollectionCommandSuccess =
  | InterpretCollectionCommandFilterSuccess
  | InterpretCollectionCommandSetListSuccess;

export type InterpretCollectionCommandResult =
  | InterpretCollectionCommandSuccess
  | {
      error:
        | "not_configured"
        | "interpret_failed"
        | "set_list_requires_catalog";
    };

const hasGatewayCredentials = (): boolean =>
  Boolean(process.env[COLLECTION_COMMAND_GATEWAY_KEY_ENV]?.trim()) ||
  Boolean(process.env.VERCEL_OIDC_TOKEN?.trim());

const buildSystemPrompt = (
  referenceDate: Date,
  facetContext?: {
    collectionStyleTags: readonly string[];
    collectionFormatTags: readonly string[];
  },
): string => {
  const calendarYear = referenceDate.getFullYear();
  const isoDate = referenceDate.toISOString().slice(0, 10);

  const lines = [
    "You convert natural language into JSON filter intent for a Discogs vinyl collection app.",
    `Today's date is ${isoDate}. The current calendar year is ${calendarYear}. Use for this/last year and last N years; applyCollectionCommandPromptRules may adjust after parse.`,
    "Map genre/style/format requests to selectedStyles, selectedFormats arrays.",
    "For explicit release years or decades, set selectedYears to those integers (OR operator).",
    "For ranges: use yearStartInclusive and yearEndExclusive (0 when unused); before/after/between phrases map to those bounds and usually clear selectedYears.",
    "Primary sort defaults to DateAddedNew unless the user asks for another order (e.g. sorted by year, rating, title, artist).",
    "Use styleOperator and formatOperator: OR (any tag), AND (all tags), NONE (exclude).",
    "Put styles the user wants to omit in excludedStyles (e.g. Deep House but not House → selectedStyles [Deep House], excludedStyles [House], styleOperator OR).",
    "Put explicit calendar years in selectedYears (e.g. from 2018 → [2018]) when the user names years or decades.",
    "Use yearOperator: OR or NONE.",
    "Put free-text artist, label, title, or note phrases in searchQuery.",
    "Pick selectedSort from: DateAddedNew, DateAddedOld, RatingHigh, RatingLow, AlbumYearNew, AlbumYearOld, AZTitle, ZATitle, AZArtist, ZAArtist.",
    "Use selectedSortSecondary None unless a clear tie-breaker is requested.",
    "Set suggestedViewName only when the user explicitly names a saved view (max 40 chars); otherwise use an empty string (the app builds a short title from filters).",
    "Put caveats in confidenceNotes when intent is ambiguous; otherwise use an empty string.",
    "Do not invent rating or date-added filters; use sort instead for ordered results.",
    "Return only fields defined in the schema.",
  ];

  if (facetContext) {
    lines.push(
      ...formatCollectionCommandFilterFacetSystemLines({
        collectionStyleTags: facetContext.collectionStyleTags,
        collectionFormatTags: facetContext.collectionFormatTags,
      }),
    );
  }

  return lines.join(" ");
};

const interpretFilterCollectionCommand = async ({
  prompt,
  collectionStyleTags,
  collectionFormatTags,
  reportingUserId,
}: {
  prompt: string;
  collectionStyleTags?: readonly string[];
  collectionFormatTags?: readonly string[];
  reportingUserId?: string;
}): Promise<
  | InterpretCollectionCommandFilterSuccess
  | { error: "not_configured" | "interpret_failed" }
> => {
  const modelId = resolveCollectionCommandModelId();
  if (!modelId) {
    return { error: "not_configured" };
  }

  try {
    const referenceDate = new Date();
    const facetContext =
      collectionStyleTags?.length || collectionFormatTags?.length
        ? {
            collectionStyleTags: collectionStyleTags ?? [],
            collectionFormatTags: collectionFormatTags ?? [],
          }
        : undefined;
    const { output } = await generateCollectionCommandStructuredOutput({
      operation: "filter-interpret",
      modelId,
      system: buildSystemPrompt(referenceDate, facetContext),
      prompt,
      schema: collectionCommandIntentGenerationSchema,
      ...(reportingUserId ? { reportingUserId } : {}),
    });

    if (!output) {
      return { error: "interpret_failed" };
    }

    const parsed = parseCollectionCommandIntentFromLlm(output);
    if (!parsed) {
      return { error: "interpret_failed" };
    }

    const intent: CollectionCommandIntent = applyCollectionCommandPromptRules(
      parsed,
      prompt,
      referenceDate,
    );

    return { mode: "filter", intent };
  } catch (error) {
    logSanitizedApiRouteFailure(
      "collection-command-interpret",
      error,
      "Collection command interpret failed",
    );
    return { error: "interpret_failed" };
  }
};

export const interpretCollectionCommand = async ({
  prompt,
  candidates,
  collectionStyleTags,
  collectionFormatTags,
  reportingUserId,
}: {
  prompt: string;
  candidates?: readonly CollectionCommandSetListCandidate[];
  collectionStyleTags?: readonly string[];
  collectionFormatTags?: readonly string[];
  reportingUserId?: string;
}): Promise<InterpretCollectionCommandResult> => {
  if (!hasGatewayCredentials()) {
    return { error: "not_configured" };
  }

  const interpretMode = await resolveCollectionCommandInterpretMode(
    prompt,
    reportingUserId,
  );

  if (interpretMode === "setList") {
    const setListPickBounds = resolveCollectionCommandSetListPickBounds(prompt);
    if (!candidates || candidates.length < setListPickBounds.pickMin) {
      return { error: "set_list_requires_catalog" };
    }

    const setList = await recommendCollectionCommandSetList({
      prompt,
      candidates,
      ...(collectionStyleTags?.length ? { collectionStyleTags } : {}),
      ...(reportingUserId ? { reportingUserId } : {}),
    });

    if (!setList) {
      return { error: "interpret_failed" };
    }

    return { mode: "setList", setList };
  }

  return interpretFilterCollectionCommand({
    prompt,
    ...(collectionStyleTags?.length ? { collectionStyleTags } : {}),
    ...(collectionFormatTags?.length ? { collectionFormatTags } : {}),
    ...(reportingUserId ? { reportingUserId } : {}),
  });
};
