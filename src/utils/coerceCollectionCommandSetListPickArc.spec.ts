import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import { coerceCollectionCommandSetListPickArc } from "src/utils/coerceCollectionCommandSetListPickArc";
import { buildCollectionCommandSetListStyleConstraints } from "src/utils/collectionCommandSetListStyleConstraints";

describe("coerceCollectionCommandSetListPickArc", () => {
  it("when accent pick uses ramp but next pick returns to primary, coerces to pivot", () => {
    const candidates = [
      collectionCommandSetListCandidateFactory.build({
        releaseId: 1,
        styles: ["Deep House"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 2,
        styles: ["Disco"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 3,
        styles: ["Deep House"],
      }),
    ];
    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "deep house with a sprinkle of disco",
      candidates,
      facetStyleTags: ["Deep House", "Disco"],
    });

    const picks = coerceCollectionCommandSetListPickArc({
      picks: [
        {
          releaseId: 1,
          position: 1,
          role: "open",
          rationale: "Opens deep",
        },
        {
          releaseId: 2,
          position: 2,
          role: "ramp",
          rationale: "Ramps into disco",
        },
        {
          releaseId: 3,
          position: 3,
          role: "peak",
          rationale: "Peak deep house",
        },
      ],
      candidatesById: new Map(
        candidates.map((candidate) => [candidate.releaseId, candidate]),
      ),
      constraints,
    });

    expect(picks[1]?.role).toBe("pivot");
  });

  it("when primary ramp teases accent the next pick lacks, coerces role and trims rationale", () => {
    const candidates = [
      collectionCommandSetListCandidateFactory.build({
        releaseId: 10,
        styles: ["Deep House"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 11,
        styles: ["Deep House"],
      }),
    ];
    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "deep house with a sprinkle of disco",
      candidates,
      facetStyleTags: ["Deep House", "Disco"],
    });

    const picks = coerceCollectionCommandSetListPickArc({
      picks: [
        {
          releaseId: 10,
          position: 1,
          role: "ramp",
          rationale: "Ramping up to disco",
        },
        {
          releaseId: 11,
          position: 2,
          role: "peak",
          rationale: "Peak deep",
        },
      ],
      candidatesById: new Map(
        candidates.map((candidate) => [candidate.releaseId, candidate]),
      ),
      constraints,
    });

    expect(picks[0]?.role).toBe("pivot");
    expect(picks[0]?.rationale).not.toMatch(/disco/i);
  });
});
