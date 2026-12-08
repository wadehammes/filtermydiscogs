import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { CrateDrawerFooterPageObject } from "src/components/CrateDrawerFooter/CrateDrawerFooter.po";
import { setupMockMatchMedia } from "src/tests/mocks/mockMatchMedia.mock";
import { screen, waitFor } from "test-utils";

let po: CrateDrawerFooterPageObject;

describe("CrateDrawerFooter", () => {
  beforeEach(() => {
    po = new CrateDrawerFooterPageObject();
    po.setupMocks();
  });

  it("renders crate management actions and open crate link on desktop", async () => {
    setupMockMatchMedia({ desktop: true });

    po.renderFooter();

    await waitFor(() => {
      expect(screen.getByRole("link", { name: /open crate/i })).toHaveAttribute(
        "href",
        "/crates/crate-1",
      );
    });

    expect(screen.getByRole("button", { name: /^more$/i })).toBeInTheDocument();
    expect(
      screen.getByRole("switch", { name: /public link/i }),
    ).not.toBeChecked();
    expect(
      screen.queryByRole("button", { name: /^copy link$/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/only you can view this crate/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^notes$/i })).not.toBePressed();
    expect(screen.getByTestId("fmdCrateSetNotesScratchpad")).not.toBeVisible();
    expect(
      screen.getByRole("group", { name: "Crate drawer actions" }),
    ).toBeInTheDocument();
  });

  it("toggles set notes scratchpad visibility on desktop", async () => {
    setupMockMatchMedia({ desktop: true });
    const user = userEvent.setup();

    po.renderFooter();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^notes$/i })).toBeEnabled();
    });

    await user.click(screen.getByRole("button", { name: /^notes$/i }));

    expect(screen.getByRole("button", { name: /^notes$/i })).toBePressed();
    expect(screen.getByTestId("fmdCrateSetNotesScratchpad")).toBeVisible();
    expect(
      screen.getByPlaceholderText("Add set notes for this gig"),
    ).toHaveFocus();

    await user.click(screen.getByRole("button", { name: /^notes$/i }));

    expect(screen.getByRole("button", { name: /^notes$/i })).not.toBePressed();
    expect(screen.getByTestId("fmdCrateSetNotesScratchpad")).not.toBeVisible();
  });

  it("toggles set notes from the mobile footer segment", async () => {
    setupMockMatchMedia({ desktop: false });
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    po.renderFooter();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^notes$/i })).toBeEnabled();
    });

    await user.click(screen.getByRole("button", { name: /^notes$/i }));

    expect(screen.getByTestId("fmdCrateSetNotesScratchpad")).toBeVisible();
    expect(
      screen.queryByRole("switch", { name: /public link/i }),
    ).not.toBeInTheDocument();
  });
});
