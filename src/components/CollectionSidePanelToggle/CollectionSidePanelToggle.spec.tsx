import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import { CollectionSidePanelTogglePageObject } from "src/components/CollectionSidePanelToggle/CollectionSidePanelToggle.po";
import { screen } from "test-utils";

let po: CollectionSidePanelTogglePageObject;

describe("CollectionSidePanelToggle", () => {
  beforeEach(() => {
    po = new CollectionSidePanelTogglePageObject();
  });

  it("renders crates and playlists segments", () => {
    po.renderCollectionSidePanelToggle();

    const cratesButton = screen.getByRole("button", {
      name: "Crates, open panel",
    });
    const playlistsButton = screen.getByRole("button", {
      name: "Playlists, open panel",
    });

    expect(cratesButton).toBeInTheDocument();
    expect(playlistsButton).toBeInTheDocument();
    expect(cratesButton).toHaveAttribute("title", "Crates");
    expect(playlistsButton).toHaveAttribute("title", "Playlists");
  });

  it("does not highlight a segment while deferSegmentHighlight is true", () => {
    po.renderCollectionSidePanelToggle({
      sidePanel: "crates",
      isDrawerOpen: true,
      deferSegmentHighlight: true,
    });

    expect(
      screen.getByRole("button", { name: "Crates, open panel" }),
    ).not.toBePressed();
    expect(
      screen.getByRole("button", { name: "Playlists, open panel" }),
    ).not.toBePressed();
  });

  it("highlights the active segment when the drawer is open", () => {
    po.renderCollectionSidePanelToggle({
      sidePanel: "crates",
      isDrawerOpen: true,
    });

    const cratesButton = screen.getByRole("button", {
      name: "Crates, close panel",
    });

    expect(cratesButton).toBePressed();
    expect(cratesButton).toHaveAttribute("title", "Close crates");
    expect(
      screen.getByRole("button", { name: "Playlists, open panel" }),
    ).not.toBePressed();
  });

  it("highlights the playlists segment with close titles when playlists are open", () => {
    po.renderCollectionSidePanelToggle({
      sidePanel: "playlists",
      isDrawerOpen: true,
    });

    const playlistsButton = screen.getByRole("button", {
      name: "Playlists, close panel",
    });

    expect(playlistsButton).toBePressed();
    expect(playlistsButton).toHaveAttribute("title", "Close playlists");
    expect(
      screen.getByRole("button", { name: "Crates, open panel" }),
    ).not.toBePressed();
  });

  it("calls onSelectSidePanel when a segment is clicked", async () => {
    const user = userEvent.setup();
    po.renderCollectionSidePanelToggle();

    await user.click(
      screen.getByRole("button", { name: "Playlists, open panel" }),
    );

    expect(po.onSelectSidePanel).toHaveBeenCalledWith("playlists");
  });
});
