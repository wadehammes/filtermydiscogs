import { beforeEach, describe, expect, it } from "@jest/globals";
import { CollectionSearchCommandSegmentPageObject } from "src/components/StickyHeaderBar/CollectionSearchCommandSegment.po";
import {
  COLLECTION_COMMAND_CHIP_LABEL,
  DEFAULT_COLLECTION_COMMAND_SHORTCUT,
} from "src/constants/collectionCommand.constants";
import { buildCollectionCommandOpenTooltip } from "src/utils/buildCollectionCommandOpenTooltip";
import { screen } from "test-utils";

let po: CollectionSearchCommandSegmentPageObject;

describe("CollectionSearchCommandSegment", () => {
  beforeEach(() => {
    po = new CollectionSearchCommandSegmentPageObject();
    po.mockOpenCollectionCommandPalette.mockClear();
  });

  it("shows an Ask chip that opens the collection command palette", async () => {
    po.renderCollectionSearchCommandSegment();

    expect(
      screen.getByTestId("fmdCollectionSearchCommandSegment"),
    ).toBeInTheDocument();

    const tooltip = buildCollectionCommandOpenTooltip(
      DEFAULT_COLLECTION_COMMAND_SHORTCUT,
    );
    const chip = screen.getByRole("button", {
      name: `${COLLECTION_COMMAND_CHIP_LABEL}${tooltip}`,
    });
    expect(chip).toHaveTextContent(COLLECTION_COMMAND_CHIP_LABEL);
    chip.click();

    expect(po.mockOpenCollectionCommandPalette).toHaveBeenCalledTimes(1);
  });
});
