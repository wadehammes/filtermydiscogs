import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";

export const normalizeSetListArtistKey = (artist: string): string =>
  artist.trim().toLowerCase();

export const hashCollectionCommandPromptSeed = (prompt: string): number => {
  let hash = 2_166_136_261;
  for (let index = 0; index < prompt.length; index += 1) {
    hash ^= prompt.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
};

const mulberry32 = (seed: number): (() => number) => {
  let state = seed >>> 0;

  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
};

const compareCandidatesForArtistPool = (
  left: CollectionCommandSetListCandidate,
  right: CollectionCommandSetListCandidate,
): number => {
  const ratingDelta = (right.rating ?? 0) - (left.rating ?? 0);
  if (ratingDelta !== 0) {
    return ratingDelta;
  }

  return (right.year ?? 0) - (left.year ?? 0);
};

const shuffleArtistKeys = (keys: readonly string[], seed: number): string[] => {
  const next = [...keys];
  const random = mulberry32(seed);

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const atIndex = next[index];
    const atSwap = next[swapIndex];
    if (atIndex === undefined || atSwap === undefined) {
      continue;
    }
    next[index] = atSwap;
    next[swapIndex] = atIndex;
  }

  return next;
};

export const diversifyCollectionCommandSetListCandidates = ({
  candidates,
  maxCount,
  maxPerArtist,
  shuffleSeed,
}: {
  candidates: readonly CollectionCommandSetListCandidate[];
  maxCount: number;
  maxPerArtist: number;
  shuffleSeed: number;
}): CollectionCommandSetListCandidate[] => {
  const targetCount = Math.min(candidates.length, maxCount);
  if (targetCount === 0) {
    return [];
  }

  const byArtist = new Map<string, CollectionCommandSetListCandidate[]>();

  for (const candidate of candidates) {
    const key = normalizeSetListArtistKey(candidate.artist);
    const bucket = byArtist.get(key) ?? [];
    bucket.push(candidate);
    byArtist.set(key, bucket);
  }

  for (const bucket of byArtist.values()) {
    bucket.sort(compareCandidatesForArtistPool);
  }

  const artistKeys = shuffleArtistKeys([...byArtist.keys()], shuffleSeed);
  const picked: CollectionCommandSetListCandidate[] = [];
  const perArtistCount = new Map<string, number>();

  let progressed = true;
  while (picked.length < targetCount && progressed) {
    progressed = false;

    for (const artistKey of artistKeys) {
      if (picked.length >= targetCount) {
        break;
      }

      const used = perArtistCount.get(artistKey) ?? 0;
      if (used >= maxPerArtist) {
        continue;
      }

      const bucket = byArtist.get(artistKey);
      const next = bucket?.[used];
      if (!next) {
        continue;
      }

      picked.push(next);
      perArtistCount.set(artistKey, used + 1);
      progressed = true;
    }
  }

  if (picked.length < targetCount) {
    const pickedIds = new Set(picked.map((row) => row.releaseId));
    for (const candidate of candidates) {
      if (picked.length >= targetCount) {
        break;
      }
      if (pickedIds.has(candidate.releaseId)) {
        continue;
      }

      const artistKey = normalizeSetListArtistKey(candidate.artist);
      const used = perArtistCount.get(artistKey) ?? 0;
      if (used >= maxPerArtist) {
        continue;
      }

      picked.push(candidate);
      pickedIds.add(candidate.releaseId);
      perArtistCount.set(artistKey, used + 1);
    }
  }

  return picked;
};
