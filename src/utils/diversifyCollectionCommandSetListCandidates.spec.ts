import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import {
  diversifyCollectionCommandSetListCandidates,
  normalizeSetListArtistKey,
} from "src/utils/diversifyCollectionCommandSetListCandidates";

describe("diversifyCollectionCommandSetListCandidates", () => {
  it("when one artist dominates the pool, caps their rows in the catalog", () => {
    const dominantArtist = "Flamingo Pier";
    const dominant = Array.from({ length: 40 }, (_, index) =>
      collectionCommandSetListCandidateFactory.poolRow({
        releaseId: index + 1,
        artist: dominantArtist,
        styles: ["Disco"],
      }),
    );
    const others = Array.from({ length: 80 }, (_, index) =>
      collectionCommandSetListCandidateFactory.poolRow({
        releaseId: 1_000 + index,
        artist: `Disco Artist ${index % 25}`,
        styles: ["Disco"],
      }),
    );
    const pool = [...dominant, ...others];

    const diversified = diversifyCollectionCommandSetListCandidates({
      candidates: pool,
      maxCount: 50,
      maxPerArtist: 3,
      shuffleSeed: 42,
    });

    const flamingoCount = diversified.filter(
      (row) =>
        normalizeSetListArtistKey(row.artist) ===
        normalizeSetListArtistKey(dominantArtist),
    ).length;

    expect(flamingoCount).toBeLessThanOrEqual(3);
    expect(diversified.length).toBeGreaterThanOrEqual(50);
    expect(new Set(diversified.map((row) => row.releaseId)).size).toBe(
      diversified.length,
    );
  });
});
