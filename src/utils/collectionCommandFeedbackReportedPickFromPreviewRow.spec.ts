import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListPreviewDisplayFactory } from "src/tests/factories/CollectionCommandSetListPreviewDisplay.factory";
import { collectionCommandFeedbackReportedPickFromPreviewRow } from "src/utils/collectionCommandFeedbackReportedPickFromPreviewRow";

describe("collectionCommandFeedbackReportedPickFromPreviewRow", () => {
  it("maps preview row fields for feedback payloads", () => {
    const row = collectionCommandSetListPreviewDisplayFactory.build().rows[0];
    if (!row) {
      throw new Error("expected preview row");
    }

    expect(collectionCommandFeedbackReportedPickFromPreviewRow(row)).toEqual({
      position: row.position,
      releaseId: row.releaseId,
      role: row.role,
      rationale: row.rationale,
      artist: row.artist,
      title: row.title,
    });
  });
});
