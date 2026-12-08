import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { EditCrateDialogPageObject } from "src/components/EditCrateDialog/EditCrateDialog.po";
import { screen, waitFor } from "test-utils";

let po: EditCrateDialogPageObject;

describe("EditCrateDialog", () => {
  beforeEach(() => {
    po = new EditCrateDialogPageObject();
    po.setupMocks();
  });

  it("renders FormDialog fields for rename and gig packing checkbox", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    po.renderHarness();

    await waitFor(() => {
      expect(
        screen.getByTestId("fmdCrateDetailHeaderActions"),
      ).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Crate actions" }),
      ).toBeEnabled();
    });

    await user.click(screen.getByRole("button", { name: "Crate actions" }));

    await waitFor(() => {
      expect(
        screen.getByRole("menu", { name: "Crate actions" }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("menuitem", { name: "Edit crate" }));

    expect(screen.getByTestId("fmdEditCrateDialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Crate name")).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "Show gig packing checklist" }),
    ).toBeInTheDocument();
  });
});
