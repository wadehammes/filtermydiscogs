import { COLLECTION_COMMAND_SET_LIST_ELECTRONIC_STYLE_HINTS } from "src/constants/collectionCommandSetListStyle.constants";
import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";
import {
  buildCollectionCommandSetListCatalogVocabulary,
  type CollectionCommandSetListCatalogVocabulary,
  candidateStyleAndGenreTags,
} from "src/utils/collectionCommandSetListCatalogVocabulary";
import {
  extractAccentStylesFromPrompt,
  resolveSetListPrimaryStyles,
} from "src/utils/collectionCommandSetListStyleAccent";
import {
  extractImplicitClubStyleExcludesForListeningBrief,
  extractIncludeStylesFromMoodAffinityHints,
  extractMoodStyleAffinityHintsFromPrompt,
  isListeningNotDjElectronicBrief,
} from "src/utils/collectionCommandSetListMoodStyleAffinities";
import { styleMatchesCollectionTag } from "src/utils/collectionCommandSetListStyleMatch";
import { definedProps } from "src/utils/definedProps";

export type CollectionCommandSetListStyleConstraints = {
  includeStyles: string[];
  primaryStyles: string[];
  accentStyles: string[];
  excludeStyles: string[];
  requireElectronic: boolean;
  vocabulary: CollectionCommandSetListCatalogVocabulary;
};

const DJ_ELECTRONIC_SET_PROMPT_PATTERN =
  /\b(?:dj(?:ing)?|spinning|(?:house|block)\s+party|club(?:\s+night)?|dance\s+floor|booth|peak\s+deep)\b/i;

const normalizeStyleLabel = (tag: string): string => tag.trim().toLowerCase();

export const isDjElectronicSetBrief = (prompt: string): boolean => {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return false;
  }

  return (
    DJ_ELECTRONIC_SET_PROMPT_PATTERN.test(trimmed) ||
    /\b(?:deep\s+house|tech\s+house|disco|techno|electronic|uk\s+garage|drum\s+(?:n\s+bass|and\s+bass))\b/i.test(
      trimmed,
    )
  );
};

const extractIncludeStylesFromPrompt = (
  prompt: string,
  collectionStyleTags: readonly string[],
): string[] => {
  const lowerPrompt = prompt.toLowerCase();
  const included: string[] = [];

  for (const style of collectionStyleTags) {
    if (lowerPrompt.includes(normalizeStyleLabel(style))) {
      included.push(style);
    }
  }

  return included;
};

const extractIncludeStylesFromCatalogHints = (
  prompt: string,
  collectionStyleTags: readonly string[],
  styleHints: readonly string[],
): string[] => {
  const lowerPrompt = prompt.toLowerCase();
  const matched: string[] = [];

  for (const hint of styleHints) {
    if (!lowerPrompt.includes(hint)) {
      continue;
    }

    for (const tag of collectionStyleTags) {
      if (styleMatchesCollectionTag(tag, [hint])) {
        matched.push(tag);
      }
    }
  }

  return matched;
};

const extractIncludeStylesFromPromptHints = (
  prompt: string,
  collectionStyleTags: readonly string[],
): string[] =>
  extractIncludeStylesFromCatalogHints(
    prompt,
    collectionStyleTags,
    COLLECTION_COMMAND_SET_LIST_ELECTRONIC_STYLE_HINTS,
  );

const extractExplicitExcludeStylesFromPrompt = (
  prompt: string,
  collectionStyleTags: readonly string[],
): string[] => {
  const excluded: string[] = [];

  for (const style of collectionStyleTags) {
    const normalized = normalizeStyleLabel(style);
    const negationPattern = new RegExp(
      `\\b(?:no|not|without|excluding|avoid)\\s+(?:${normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`,
      "i",
    );
    if (negationPattern.test(prompt)) {
      excluded.push(style);
    }
  }

  return excluded;
};

const tagMatchesCollectionElectronicPool = (
  tag: string,
  vocabulary: CollectionCommandSetListCatalogVocabulary,
): boolean =>
  vocabulary.electronicTagsInCollection.some((electronicTag) =>
    styleMatchesCollectionTag(tag, [electronicTag]),
  );

export const candidateHasElectronicStyle = (
  candidate: CollectionCommandSetListCandidate,
  vocabulary: CollectionCommandSetListCatalogVocabulary,
): boolean =>
  candidateStyleAndGenreTags(candidate).some((tag) =>
    tagMatchesCollectionElectronicPool(tag, vocabulary),
  );

export const buildCollectionCommandSetListStyleConstraints = ({
  prompt,
  candidates,
  facetStyleTags,
}: {
  prompt: string;
  candidates: readonly CollectionCommandSetListCandidate[];
  facetStyleTags?: readonly string[];
}): CollectionCommandSetListStyleConstraints => {
  const vocabulary = buildCollectionCommandSetListCatalogVocabulary({
    candidates,
    ...definedProps({ facetStyleTags }),
  });
  const moodAffinityHints = extractMoodStyleAffinityHintsFromPrompt(prompt);
  const includeStyles = [
    ...new Set([
      ...extractIncludeStylesFromPrompt(prompt, vocabulary.collectionStyleTags),
      ...extractIncludeStylesFromPromptHints(
        prompt,
        vocabulary.collectionStyleTags,
      ),
      ...extractIncludeStylesFromMoodAffinityHints(
        moodAffinityHints,
        vocabulary.collectionStyleTags,
      ),
    ]),
  ];
  const explicitExcludes = extractExplicitExcludeStylesFromPrompt(
    prompt,
    vocabulary.collectionStyleTags,
  );
  const requireElectronic = isDjElectronicSetBrief(prompt);
  const implicitExcludes = requireElectronic
    ? vocabulary.nonElectronicTagsInCollection
    : [];
  const listeningBriefClubExcludes = isListeningNotDjElectronicBrief(
    prompt,
    requireElectronic,
  )
    ? extractImplicitClubStyleExcludesForListeningBrief(
        prompt,
        vocabulary.collectionStyleTags,
      )
    : [];

  const excludeStyles = [
    ...new Set([
      ...explicitExcludes,
      ...implicitExcludes,
      ...listeningBriefClubExcludes,
    ]),
  ];
  const accentStyles = extractAccentStylesFromPrompt(
    prompt,
    vocabulary.collectionStyleTags,
  );
  const primaryStyles = resolveSetListPrimaryStyles({
    includeStyles,
    accentStyles,
  });

  return {
    includeStyles,
    primaryStyles,
    accentStyles,
    excludeStyles,
    requireElectronic,
    vocabulary,
  };
};

export const candidateMatchesSetListStyleConstraints = (
  candidate: CollectionCommandSetListCandidate,
  constraints: CollectionCommandSetListStyleConstraints,
): boolean => {
  const tags = candidateStyleAndGenreTags(candidate);

  if (constraints.excludeStyles.length > 0) {
    const isExcluded = tags.some((tag) =>
      styleMatchesCollectionTag(tag, constraints.excludeStyles),
    );
    if (isExcluded) {
      return false;
    }
  }

  if (
    constraints.requireElectronic &&
    !candidateHasElectronicStyle(candidate, constraints.vocabulary)
  ) {
    return false;
  }

  if (constraints.includeStyles.length === 0) {
    return true;
  }

  return tags.some((tag) =>
    styleMatchesCollectionTag(tag, constraints.includeStyles),
  );
};
