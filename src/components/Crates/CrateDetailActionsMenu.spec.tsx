import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { crateDrawerPartiallyPackedResponse } from "src/components/CrateDrawer/crateDrawerTestSetup";
import { CrateDetailActionsMenuPageObject } from "src/components/Crates/CrateDetailActionsMenu.po";
import { expectPortaledPopupAttachedToBody } from "src/tests/filterControlTestHelpers";
import { screen, waitFor } from "test-utils";

let po: CrateDetailActionsMenuPageObject;

const openCrateActionsMenu = async () => {
  const user = userEvent.setup({ pointerEventsCheck: 0 });

  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Crate actions" })).toBeEnabled();
  });

  await user.click(screen.getByRole("button", { name: "Crate actions" }));

  await waitFor(() => {
    expect(
      screen.getByRole("menu", { name: "Crate actions" }),
    ).toBeInTheDocument();
  });

  return user;
};

describe("CrateDetailActionsMenu", () => {
  beforeEach(() => {
    po = new CrateDetailActionsMenuPageObject();
    po.setupMocks();
  });

  it("renders crate actions trigger", async () => {
    po.renderMenu();

    await waitFor(() => {
      expect(
        screen.getByTestId("fmdCrateDetailHeaderActions"),
      ).toBeInTheDocument();
    });
  });

  it("opens menu with edit and delete actions", async () => {
    po.renderMenu();

    await openCrateActionsMenu();

    expect(
      screen.getByRole("menuitem", { name: "Edit crate" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /Delete crate/ }),
    ).toBeInTheDocument();
  });

  it("portals the crate actions menu to document.body", async () => {
    po.renderMenu();

    await openCrateActionsMenu();

    expectPortaledPopupAttachedToBody(
      screen.getByRole("menu", { name: "Crate actions" }),
    );
  });

  it("opens edit crate dialog from the menu", async () => {
    po.renderMenu();

    const user = await openCrateActionsMenu();
    await user.click(screen.getByRole("menuitem", { name: "Edit crate" }));

    expect(screen.getByTestId("fmdEditCrateDialog")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Edit Crate" }),
    ).toBeInTheDocument();
  });

  it("when the crate has staged releases, enables Generate mosaic in the actions menu", async () => {
    po.mockApi.crate.mockResolvedValue(crateDrawerPartiallyPackedResponse);

    po.renderMenu();

    await openCrateActionsMenu();

    expect(
      screen.getByRole("menuitem", { name: "Generate mosaic" }),
    ).not.toHaveAttribute("aria-disabled", "true");
  });
});
