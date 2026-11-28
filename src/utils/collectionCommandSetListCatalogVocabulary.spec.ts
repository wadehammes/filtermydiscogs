import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import { buildCollectionCommandSetListCatalogVocabulary } from "src/utils/collectionCommandSetListCatalogVocabulary";

describe("buildCollectionCommandSetListCatalogVocabulary", () => {
  it("when facet styles and catalog differ, merges into collection style tags", () => {
    const candidates = [
      collectionCommandSetListCandidateFactory.build({
        styles: ["Deep House"],
        genres: ["Electronic"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 2,
        styles: ["Folk"],
        genres: ["Rock"],
      }),
    ];

    const vocabulary = buildCollectionCommandSetListCatalogVocabulary({
      candidates,
      facetStyleTags: ["Disco", "Deep House"],
    });

    expect(vocabulary.collectionStyleTags).toEqual(
      expect.arrayContaining(["Disco", "Deep House", "Folk"]),
    );
    expect(vocabulary.electronicTagsInCollection).toEqual(
      expect.arrayContaining(["Deep House", "Disco"]),
    );
    expect(vocabulary.nonElectronicTagsInCollection).toEqual(
      expect.arrayContaining(["Folk", "Rock"]),
    );
  });
});
