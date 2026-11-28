import {
  COLLECTION_COMMAND_SET_LIST_MINUTES_PER_PICK,
  COLLECTION_COMMAND_SET_LIST_PICK_FLOOR,
  COLLECTION_COMMAND_SET_LIST_PICK_MAX,
  COLLECTION_COMMAND_SET_LIST_PICK_MIN,
} from "src/constants/collectionCommandSetList.constants";

export type CollectionCommandSetListPickBounds = {
  pickMin: number;
  pickMax: number;
  durationMinutes: number | null;
  partyBrief: boolean;
  explicitPickCount: number | null;
};

const PARTY_BRIEF_PATTERN =
  /\b(?:house\s+party|block\s+party|day\s+party|dinner\s+party|afterparty|use\s+party|for\s+a\s+party|party)\b/i;

const EXPLICIT_PICK_COUNT_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
};

const EXPLICIT_PICK_COUNT_PATTERN =
  /\b(?:give\s+me|i\s+want|want|need|just|only|pick|curate)\s+(?:me\s+)?(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+(?:record|records|release|releases|pick|picks|album|albums)\b|\b(?:just|only)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:record|records|release|releases|pick|picks)\b/gi;

export const isCollectionCommandSetListPartyBrief = (prompt: string): boolean =>
  PARTY_BRIEF_PATTERN.test(prompt.trim());

const parseExplicitPickCountToken = (token: string): number | null => {
  const normalized = token.trim().toLowerCase();
  const fromWord = EXPLICIT_PICK_COUNT_WORDS[normalized];
  if (fromWord !== undefined) {
    return fromWord;
  }

  const asNumber = Number(normalized);
  if (Number.isFinite(asNumber) && asNumber > 0) {
    return Math.trunc(asNumber);
  }

  return null;
};

export const parseCollectionCommandSetListExplicitPickCount = (
  prompt: string,
): number | null => {
  const trimmed = prompt.trim();
  let lastMatch: number | null = null;

  for (const match of trimmed.matchAll(EXPLICIT_PICK_COUNT_PATTERN)) {
    const token = match[1] ?? match[2];
    if (!token) {
      continue;
    }

    const parsed = parseExplicitPickCountToken(token);
    if (parsed !== null) {
      lastMatch = parsed;
    }
  }

  return lastMatch;
};

export const parseCollectionCommandSetListDurationMinutes = (
  prompt: string,
): number | null => {
  const trimmed = prompt.trim();
  let maxMinutes = 0;
  let matched = false;

  for (const match of trimmed.matchAll(
    /\b(\d+(?:\.\d+)?)\s*-\s*(?:min|mins|minute|minutes|hour|hours|hr|hrs)\b/gi,
  )) {
    matched = true;
    const value = Number(match[1]);
    const unit = match[0].toLowerCase();
    maxMinutes = Math.max(
      maxMinutes,
      unit.includes("hour") || unit.includes("hr") ? value * 60 : value,
    );
  }

  for (const match of trimmed.matchAll(
    /\b(\d+(?:\.\d+)?)\s*(?:min|mins|minute|minutes)\b/gi,
  )) {
    matched = true;
    maxMinutes = Math.max(maxMinutes, Number(match[1]));
  }

  for (const match of trimmed.matchAll(
    /\b(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours)\b/gi,
  )) {
    matched = true;
    maxMinutes = Math.max(maxMinutes, Number(match[1]) * 60);
  }

  return matched ? maxMinutes : null;
};

const clampPickCount = (count: number): number =>
  Math.min(
    Math.max(count, COLLECTION_COMMAND_SET_LIST_PICK_FLOOR),
    COLLECTION_COMMAND_SET_LIST_PICK_MAX,
  );

export const resolveCollectionCommandSetListPickBounds = (
  prompt: string,
): CollectionCommandSetListPickBounds => {
  const durationMinutes = parseCollectionCommandSetListDurationMinutes(prompt);
  const partyBrief = isCollectionCommandSetListPartyBrief(prompt);
  const explicitRaw = parseCollectionCommandSetListExplicitPickCount(prompt);
  const explicitPickCount =
    explicitRaw === null ? null : clampPickCount(explicitRaw);

  if (explicitPickCount !== null) {
    return {
      pickMin: explicitPickCount,
      pickMax: explicitPickCount,
      durationMinutes,
      partyBrief,
      explicitPickCount,
    };
  }

  let pickMin = COLLECTION_COMMAND_SET_LIST_PICK_MIN;

  if (durationMinutes !== null && durationMinutes > 0) {
    pickMin = Math.max(
      pickMin,
      Math.ceil(durationMinutes / COLLECTION_COMMAND_SET_LIST_MINUTES_PER_PICK),
    );
  }

  pickMin = Math.min(pickMin, COLLECTION_COMMAND_SET_LIST_PICK_MAX);

  return {
    pickMin,
    pickMax: COLLECTION_COMMAND_SET_LIST_PICK_MAX,
    durationMinutes,
    partyBrief,
    explicitPickCount: null,
  };
};

export const formatCollectionCommandSetListPickBoundsForPrompt = (
  bounds: CollectionCommandSetListPickBounds,
): string => {
  if (bounds.explicitPickCount !== null) {
    return `User asked for exactly ${bounds.explicitPickCount} releases — return exactly ${bounds.explicitPickCount} picks in order.`;
  }

  const parts = [
    `Include at least ${bounds.pickMin} releases (maximum ${bounds.pickMax}).`,
  ];

  if (bounds.durationMinutes !== null) {
    parts.push(
      `The brief implies about ${bounds.durationMinutes} minutes — aim for ${bounds.pickMin} or more records in play order (~1 release every ${COLLECTION_COMMAND_SET_LIST_MINUTES_PER_PICK} minutes).`,
    );
  }

  parts.push(
    "Default set-list brief: never return fewer than 8 unless the user asked for a specific count.",
  );

  return parts.join(" ");
};
