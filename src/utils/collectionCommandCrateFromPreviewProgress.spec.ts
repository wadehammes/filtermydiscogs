import { describe, expect, it } from "@jest/globals";
import { COLLECTION_COMMAND_CREATE_CRATE_PROGRESS_CREATING } from "src/constants/collectionCommand.constants";
import { resolveCollectionCommandCrateFromPreviewLoadingText } from "src/utils/collectionCommandCrateFromPreviewProgress";

describe("resolveCollectionCommandCrateFromPreviewLoadingText", () => {
  it("when the crate is being created, uses the creating label", () => {
    expect(
      resolveCollectionCommandCrateFromPreviewLoadingText({
        phase: "creating",
      }),
    ).toBe(COLLECTION_COMMAND_CREATE_CRATE_PROGRESS_CREATING);
  });

  it("when releases are being added, shows processed count", () => {
    expect(
      resolveCollectionCommandCrateFromPreviewLoadingText({
        phase: "adding",
        processed: 3,
        total: 8,
      }),
    ).toBe("Adding releases… (3/8)");
  });
});
