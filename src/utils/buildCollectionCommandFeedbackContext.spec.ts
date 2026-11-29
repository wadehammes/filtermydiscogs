import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { buildCollectionCommandFeedbackContext } from "src/utils/buildCollectionCommandFeedbackContext";
import { buildCollectionCommandSetListPreviewRows } from "src/utils/collectionCommandSetListReleases";

describe("buildCollectionCommandFeedbackContext", () => {
  it("when a set-list row is reported, includes reported pick and set list picks", () => {
    const release = releaseFactory.build({
      id: 42,
      basic_information: {
        id: 42,
        title: "Peak Hour",
      },
    });
    const setList = collectionCommandSetListRecommendationFactory.forReleaseIds(
      [42],
    );
    const rows = buildCollectionCommandSetListPreviewRows({
      setList,
      releases: [release],
    });
    const row = rows[0];
    if (!row) {
      throw new Error("expected preview row");
    }

    expect(
      buildCollectionCommandFeedbackContext({
        prompt: "club set",
        preview: null,
        previewSetList: setList,
        previewIntent: null,
        reportedPickRow: row,
      }),
    ).toEqual(
      expect.objectContaining({
        feedbackMode: "setList",
        reportedPick: expect.objectContaining({
          releaseId: 42,
          position: 1,
          title: "Peak Hour",
        }),
        setListPicks: [
          expect.objectContaining({
            releaseId: 42,
            position: 1,
          }),
        ],
      }),
    );
  });
});
