import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import {
  CollectionCommandSetListPickReportDialogPageObject,
  mockSubmitCollectionCommandSetListPickReport,
} from "src/components/CollectionCommandSetListPickReportDialog/CollectionCommandSetListPickReportDialog.po";
import { COLLECTION_COMMAND_SET_LIST_PICK_REPORT_TRAINING_NOTE } from "src/constants/collectionCommand.constants";
import { screen, waitFor } from "test-utils";

let po: CollectionCommandSetListPickReportDialogPageObject;

describe("CollectionCommandSetListPickReportDialog", () => {
  beforeEach(() => {
    po = new CollectionCommandSetListPickReportDialogPageObject();
    jest.clearAllMocks();
    mockSubmitCollectionCommandSetListPickReport.mockResolvedValue(true);
  });

  it("when Send report is submitted with a category, forwards the pick report and closes", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();

    po.renderCollectionCommandSetListPickReportDialog({ onClose });

    expect(
      screen.getByText(COLLECTION_COMMAND_SET_LIST_PICK_REPORT_TRAINING_NOTE),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("radio", { name: "Wrong role for this slot" }),
    );
    await user.click(screen.getByRole("button", { name: "Send report" }));

    await waitFor(() => {
      expect(mockSubmitCollectionCommandSetListPickReport).toHaveBeenCalledWith(
        expect.objectContaining({
          category: "pick_wrong_role",
          name: "Ada",
          email: "user@example.com",
        }),
      );
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it("when Send report is clicked without a category, shows validation message", async () => {
    const user = userEvent.setup();

    po.renderCollectionCommandSetListPickReportDialog({ onClose: jest.fn() });

    await user.click(screen.getByRole("button", { name: "Send report" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Choose an option");
    expect(mockSubmitCollectionCommandSetListPickReport).not.toHaveBeenCalled();
  });
});
