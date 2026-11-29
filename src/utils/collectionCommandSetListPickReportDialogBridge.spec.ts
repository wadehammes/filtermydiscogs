import { describe, expect, it, jest } from "@jest/globals";
import { collectionCommandSetListPreviewDisplayFactory } from "src/tests/factories/CollectionCommandSetListPreviewDisplay.factory";
import { collectionCommandSetListRecommendationFactory } from "src/tests/factories/CollectionCommandSetListRecommendation.factory";
import {
  openCollectionCommandSetListPickReportDialog,
  registerCollectionCommandSetListPickReportDialogOpen,
} from "src/utils/collectionCommandSetListPickReportDialogBridge";

describe("collectionCommandSetListPickReportDialogBridge", () => {
  it("open forwards to the registered handler", () => {
    const onOpen = jest.fn();
    const unregister =
      registerCollectionCommandSetListPickReportDialogOpen(onOpen);

    const previewSetList =
      collectionCommandSetListRecommendationFactory.build();
    const row = collectionCommandSetListPreviewDisplayFactory.build().rows[0];
    if (!row) {
      throw new Error("expected preview row");
    }

    openCollectionCommandSetListPickReportDialog({
      prompt: "house set",
      previewSetList,
      row,
    });

    expect(onOpen).toHaveBeenCalledTimes(1);
    unregister();
  });
});
