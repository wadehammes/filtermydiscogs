import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import {
  buildCollectionCommandSetListStyleConstraints,
  candidateMatchesSetListStyleConstraints,
} from "src/utils/collectionCommandSetListStyleConstraints";

const catalog = [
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
    styles: ["Folk"],
  }),
];

describe("buildCollectionCommandSetListStyleConstraints", () => {
  it("when prompt names dance styles for a DJ set, excludes folk from the catalog", () => {
    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt:
        "Djing a house party, laid back deep house, peak deep and maybe some disco",
      candidates: catalog,
    });

    expect(constraints.requireElectronic).toBe(true);
    expect(constraints.includeStyles).toEqual(
      expect.arrayContaining(["Deep House", "Disco"]),
    );
    expect(constraints.accentStyles).toEqual(expect.arrayContaining(["Disco"]));
    expect(constraints.primaryStyles).toEqual(
      expect.arrayContaining(["Deep House"]),
    );
    expect(constraints.excludeStyles).toEqual(expect.arrayContaining(["Folk"]));
  });

  it("when DJ set brief, rejects rock and americana catalog tags", () => {
    const diverseCatalog = [
      ...catalog,
      collectionCommandSetListCandidateFactory.build({
        releaseId: 4,
        styles: ["Rock"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 5,
        styles: ["Americana"],
      }),
    ];

    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "Djing a house party with deep house",
      candidates: diverseCatalog,
    });

    expect(constraints.excludeStyles).toEqual(
      expect.arrayContaining(["Rock", "Americana", "Folk"]),
    );
    expect(
      candidateMatchesSetListStyleConstraints(
        collectionCommandSetListCandidateFactory.build({ styles: ["Rock"] }),
        constraints,
      ),
    ).toBe(false);
  });

  it("when brief is dark minimal grooves for listening, maps mood affinities and excludes club house", () => {
    const minimalCatalog = [
      collectionCommandSetListCandidateFactory.build({
        releaseId: 1,
        styles: ["Minimal"],
        genres: ["Electronic"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 2,
        styles: ["Dub Techno"],
        genres: ["Electronic"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 3,
        styles: ["Tech House"],
        genres: ["Electronic"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 4,
        styles: ["House"],
        genres: ["Electronic"],
      }),
    ];

    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "dark, minimal grooves for late night listening",
      candidates: minimalCatalog,
      facetStyleTags: ["Minimal", "Dub Techno", "Tech House", "House"],
    });

    expect(constraints.includeStyles).toEqual(
      expect.arrayContaining(["Minimal", "Dub Techno"]),
    );
    expect(constraints.excludeStyles).toEqual(
      expect.arrayContaining(["Tech House", "House"]),
    );
    const techHouseCandidate = minimalCatalog[2];
    if (!techHouseCandidate) {
      throw new Error("expected tech house candidate in catalog");
    }
    expect(
      candidateMatchesSetListStyleConstraints(techHouseCandidate, constraints),
    ).toBe(false);
  });

  it("when brief asks for ambient, maps ambient hint to catalog Ambient include style", () => {
    const ambientCatalog = [
      collectionCommandSetListCandidateFactory.build({
        releaseId: 1,
        styles: ["Ambient"],
        genres: ["Electronic"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 2,
        styles: ["House"],
        genres: ["Electronic"],
      }),
    ];

    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "ninety minute ambient vinyl set for a quiet bar",
      candidates: ambientCatalog,
      facetStyleTags: ["Ambient", "House"],
    });

    expect(constraints.includeStyles).toEqual(
      expect.arrayContaining(["Ambient"]),
    );
    expect(
      candidateMatchesSetListStyleConstraints(
        ambientCatalog[1] as (typeof ambientCatalog)[1],
        constraints,
      ),
    ).toBe(false);
  });

  it("when candidate is folk, candidateMatchesSetListStyleConstraints is false", () => {
    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "DJ set with deep house only",
      candidates: catalog,
      facetStyleTags: ["Deep House", "Disco", "Folk"],
    });
    const folkCandidate = collectionCommandSetListCandidateFactory.build({
      styles: ["Folk"],
      genres: [],
    });

    expect(
      candidateMatchesSetListStyleConstraints(folkCandidate, constraints),
    ).toBe(false);
  });
});
