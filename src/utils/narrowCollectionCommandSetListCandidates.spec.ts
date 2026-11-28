import { describe, expect, it } from "@jest/globals";
import { COLLECTION_COMMAND_SET_LIST_PICK_MIN } from "src/constants/collectionCommandSetList.constants";
import { collectionCommandSetListCandidateFactory } from "src/tests/factories/CollectionCommandSetListCandidate.factory";
import { buildCollectionCommandSetListStyleConstraints } from "src/utils/collectionCommandSetListStyleConstraints";
import { narrowCollectionCommandSetListCandidates } from "src/utils/narrowCollectionCommandSetListCandidates";

describe("narrowCollectionCommandSetListCandidates", () => {
  it("when DJ prompt names deep house, drops folk releases from the catalog sent to the model", () => {
    const candidates = [
      ...collectionCommandSetListCandidateFactory.catalog(8, {
        styles: ["Deep House"],
        genres: ["Electronic"],
      }),
      collectionCommandSetListCandidateFactory.build({
        releaseId: 99,
        styles: ["Folk"],
      }),
    ];
    const constraints = buildCollectionCommandSetListStyleConstraints({
      prompt: "DJ set deep house and disco",
      candidates,
    });

    const narrowed = narrowCollectionCommandSetListCandidates({
      candidates,
      constraints,
    });

    expect(narrowed.some((candidate) => candidate.releaseId === 99)).toBe(
      false,
    );
    expect(narrowed.length).toBeGreaterThanOrEqual(
      COLLECTION_COMMAND_SET_LIST_PICK_MIN,
    );
  });
});
