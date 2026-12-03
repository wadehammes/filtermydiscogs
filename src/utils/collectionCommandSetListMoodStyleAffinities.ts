import { styleMatchesCollectionTag } from "src/utils/collectionCommandSetListStyleMatch";

const breakbeatMoodHints = [
  "breakbeat",
  "breaks",
  "big beat",
  "broken beat",
  "nu skool breaks",
  "acid breaks",
] as const;

const psyMoodHints = [
  "psytrance",
  "goa trance",
  "psybient",
  "dark psytrance",
  "progressive psytrance",
] as const;

export const COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS = {
  minimal: [
    "minimal",
    "minimal techno",
    "microhouse",
    "deep techno",
    "dub techno",
    "ambient techno",
    "downtempo",
  ],
  dark: [
    "dark",
    "dark ambient",
    "drone",
    "dub techno",
    "industrial techno",
    "industrial",
    "ebm",
  ],
  grooves: ["microhouse", "dub techno", "deep techno", "downtempo", "trip hop"],
  ambient: [
    "ambient",
    "dark ambient",
    "drone",
    "space ambient",
    "psybient",
    "berlin school",
    "meditation",
  ],
  chill: [
    "downtempo",
    "trip hop",
    "balearic",
    "lounge",
    "chillwave",
    "ambient dub",
    "nu-jazz",
    "illbient",
  ],
  downtempo: [
    "downtempo",
    "trip hop",
    "lounge",
    "nu-jazz",
    "bossa nova",
    "lo-fi",
  ],
  soft: ["ambient", "downtempo", "lounge", "chill house", "new age"],
  psychedelic: [...psyMoodHints, "forest", "progressive trance"],
  psy: psyMoodHints,
  melodic: [
    "melodic techno",
    "melodic trance",
    "progressive trance",
    "melodic house",
    "uplifting trance",
  ],
  hypnotic: [
    "minimal techno",
    "dub techno",
    "microhouse",
    "schaffel",
    "progressive trance",
    "melodic techno",
  ],
  uplifting: [
    "uplifting trance",
    "trance",
    "progressive trance",
    "anthem trance",
  ],
  industrial: [
    "ebm",
    "industrial",
    "industrial techno",
    "dark electro",
    "aggrotech",
    "witch house",
  ],
  acid: ["acid techno", "acid house", "acid trance", "acid breaks"],
  breaks: breakbeatMoodHints,
  breakbeat: breakbeatMoodHints,
  dub: ["dub techno", "ambient dub", "dubstep", "dub house", "psydub"],
  disco: ["disco", "nu disco", "italo disco", "boogie", "hi-nrg"],
  funk: ["funk", "acid jazz", "funktronica", "future funk", "soulful house"],
  trance: [
    "trance",
    "progressive trance",
    "uplifting trance",
    "acid trance",
    "psytrance",
  ],
  garage: [
    "uk garage",
    "garage",
    "2-step",
    "bassline",
    "future garage",
    "speed garage",
  ],
  jungle: [
    "jungle",
    "drum n bass",
    "drum and bass",
    "liquid funk",
    "ragga jungle",
  ],
  dubstep: [
    "dubstep",
    "uk dubstep",
    "deep dubstep",
    "melodic dubstep",
    "chillstep",
  ],
  experimental: ["idm", "glitch", "ambient idm", "breakcore", "electro"],
  electro: ["electro", "electroclash", "detroit electro", "freestyle"],
  techno: [
    "detroit techno",
    "minimal techno",
    "dub techno",
    "melodic techno",
    "acid techno",
    "ambient techno",
    "hard techno",
  ],
  groovy: [
    "deep house",
    "funk",
    "disco",
    "nu disco",
    "acid jazz",
    "microhouse",
  ],
} as const;

export const COLLECTION_COMMAND_SET_LIST_MOOD_EXTRA_PROMPT_PATTERNS: ReadonlyArray<{
  pattern: RegExp;
  hints: readonly string[];
}> = [
  {
    pattern: /\btrip[\s-]?hop\b/i,
    hints: ["trip hop", "downtempo", "illbient"],
  },
  {
    pattern: /\bdrum\s+(?:and|n)\s+bass\b/i,
    hints: ["drum n bass", "drum and bass", "jungle", "liquid funk"],
  },
  {
    pattern: /\bdnb\b/i,
    hints: ["drum n bass", "drum and bass", "jungle"],
  },
];

export const COLLECTION_COMMAND_SET_LIST_CLUB_STYLES_FOR_LISTENING_BRIEF = [
  "house",
  "tech house",
  "deep house",
] as const;

const LISTENING_NOT_DJ_BRIEF_PATTERN =
  /\b(?:minimal|grooves?|headphones|listening|late\s+night|downtempo|ambient|chill(?:ed|out)?|soft|cocktail|background)\b/i;

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const promptMentionsMoodWord = (prompt: string, mood: string): boolean =>
  new RegExp(`\\b${escapeRegExp(mood)}\\b`, "i").test(prompt);

export const extractMoodStyleAffinityHintsFromPrompt = (
  prompt: string,
): string[] => {
  const hints: string[] = [];

  for (const [mood, affinityHints] of Object.entries(
    COLLECTION_COMMAND_SET_LIST_MOOD_AFFINITY_HINTS,
  )) {
    if (!promptMentionsMoodWord(prompt, mood)) {
      continue;
    }

    hints.push(...affinityHints);
  }

  for (const {
    pattern,
    hints: patternHints,
  } of COLLECTION_COMMAND_SET_LIST_MOOD_EXTRA_PROMPT_PATTERNS) {
    if (!pattern.test(prompt)) {
      continue;
    }

    hints.push(...patternHints);
  }

  return [...new Set(hints)];
};

export const isListeningNotDjElectronicBrief = (
  prompt: string,
  requireElectronic: boolean,
): boolean => !requireElectronic && LISTENING_NOT_DJ_BRIEF_PATTERN.test(prompt);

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
