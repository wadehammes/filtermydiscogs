import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import {
  crateDrawerDefaultCrate,
  crateDrawerDefaultDetail,
  crateDrawerReleaseUnpacked,
} from "src/components/CrateDrawer/crateDrawerTestSetup";
import { CrateSetNotesScratchpadPageObject } from "src/components/CrateSetNotesScratchpad/CrateSetNotesScratchpad.po";
import { CRATE_SET_NOTES_PLACEHOLDER_DRAWER } from "src/components/CrateSetNotesScratchpad/crateSetNotesScratchpad.constants";
import { CRATE_NOTES_MAX_LENGTH } from "src/constants/crate";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { cratesResponseFactory } from "src/tests/factories/CratesResponse.factory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { createCrateResponseFactory } from "src/tests/factories/CreateCrateResponse.factory";
import { screen, waitFor, within } from "test-utils";

let po: CrateSetNotesScratchpadPageObject;

describe("CrateSetNotesScratchpad", () => {
  beforeEach(() => {
    po = new CrateSetNotesScratchpadPageObject();
    po.setupMocks();

    po.mockApi.crates.mockResolvedValue(
      cratesResponseFactory.withCrates([
        { ...crateDrawerDefaultCrate, notes: null },
      ]),
    );
    po.mockApi.crate.mockResolvedValue(
      crateWithReleasesResponseFactory.withReleases(
        { ...crateDrawerDefaultDetail, notes: null },
        [crateDrawerReleaseUnpacked],
      ),
    );
  });

  it("renders an inline textarea with placeholder and char counter", async () => {
    po.renderScratchpad();

    const scratchpad = await screen.findByTestId("fmdCrateSetNotesScratchpad");
    const textarea = within(scratchpad).getByPlaceholderText(
      CRATE_SET_NOTES_PLACEHOLDER_DRAWER,
    );

    await waitFor(() => {
      expect(textarea).not.toBeDisabled();
    });

    expect(textarea).toBeInTheDocument();
    expect(
      within(scratchpad).getByText(`0 / ${CRATE_NOTES_MAX_LENGTH}`),
    ).toBeInTheDocument();
  });

  it("autosaves notes on blur", async () => {
    po.mockApi.updateCrate.mockResolvedValue(
      createCrateResponseFactory.forCrate(
        crateFactory.defaultTestCrate({
          id: crateDrawerDefaultDetail.id,
          notes: "Headline set",
        }),
      ),
    );

    const user = userEvent.setup();

    po.renderScratchpad();

    const textarea = await screen.findByPlaceholderText(
      CRATE_SET_NOTES_PLACEHOLDER_DRAWER,
    );

    await waitFor(() => {
      expect(textarea).not.toBeDisabled();
    });

    await user.type(textarea, "Headline set");
    await user.tab();

    await waitFor(() => {
      expect(po.mockApi.updateCrate).toHaveBeenCalledWith(
        crateDrawerDefaultDetail.id,
        { notes: "Headline set" },
      );
    });
  });
});
