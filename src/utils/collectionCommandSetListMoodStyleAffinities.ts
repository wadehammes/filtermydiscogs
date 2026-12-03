import { styleMatchesCollectionTag } from "src/utils/collectionCommandSetListStyleMatch";

export const COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS = {
  minimal: [
    "minimal",
    "microhouse",
    "dub techno",
    "dub",
    "ambient",
    "downtempo",
  ],
  dark: ["dark", "dub techno", "ambient", "ebm", "techno"],
} as const;

export const COLLECTION_COMMAND_SET_LIST_CLUB_STYLES_FOR_LISTENING_BRIEF = [
  "house",
  "tech house",
  "deep house",
] as const;

const LISTENING_NOT_DJ_BRIEF_PATTERN =
  /\b(?:minimal|grooves?|headphones|listening|late\s+night|downtempo)\b/i;

export const extractMoodStyleAffinityHintsFromPrompt = (
  prompt: string,
): string[] => {
  const lowerPrompt = prompt.toLowerCase();
  const hints: string[] = [];

  for (const [mood, affinityHints] of Object.entries(
    COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS,
  )) {
    if (!lowerPrompt.includes(mood)) {
      continue;
    }

    hints.push(...affinityHints);
  }

  return [...new Set(hints)];
};

export const isListeningNotDjElectronicBrief = (
  prompt: string,
  requireElectronic: boolean,
): boolean =>
  !requireElectronic && LISTENING_NOT_DJ_BRIEF_PATTERN.test(prompt);

export const extractIncludeStylesFromMoodAffinityHints = (
  moodHints: readonly string[],
  collectionStyleTags: readonly string[],
): string[] => {
  const matched: string[] = [];

  for (const hint of moodHints) {
    for (const tag of collectionStyleTags) {
      if (styleMatchesCollectionTag(tag, [hint])) {
        matched.push(tag);
      }
    }
  }

  return matched;
};

export const extractImplicitClubStyleExcludesForListeningBrief = (
  prompt: string,
  collectionStyleTags: readonly string[],
): string[] => {
  const lowerPrompt = prompt.toLowerCase();
  const excluded: string[] = [];

  for (const clubHint of COLLECTION_COMMAND_SET_LIST_CLUB_STYLES_FOR_LISTENING_BRIEF) {
    if (lowerPrompt.includes(clubHint)) {
      continue;
    }

    for (const tag of collectionStyleTags) {
      if (styleMatchesCollectionTag(tag, [clubHint])) {
        excluded.push(tag);
      }
    }
  }

  return excluded;
};