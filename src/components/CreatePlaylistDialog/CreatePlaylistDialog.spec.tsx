import { beforeEach, describe, expect, it } from "@jest/globals";
import { CreatePlaylistDialogPageObject } from "src/components/CreatePlaylistDialog/CreatePlaylistDialog.po";
import { screen } from "test-utils";

let po: CreatePlaylistDialogPageObject;

describe("CreatePlaylistDialog", () => {
  beforeEach(() => {
    po = new CreatePlaylistDialogPageObject();
  });

  it("opens a dialog with playlist name field and create action", () => {
    po.renderCreatePlaylistDialog();

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Playlist name")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create playlist" }),
    ).toBeInTheDocument();
  });
});
