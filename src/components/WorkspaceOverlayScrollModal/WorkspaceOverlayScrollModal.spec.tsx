import { beforeEach, describe, expect, it } from "@jest/globals";
import dialogStyles from "src/components/AppDialog/AppDialog.module.css";
import scrollModalStyles from "src/components/ScrollModal/ScrollModal.module.css";
import { WorkspaceOverlayScrollModalPageObject } from "src/components/WorkspaceOverlayScrollModal/WorkspaceOverlayScrollModal.po";
import portalStyles from "src/styles/modules/base-ui-portal.module.css";
import { screen } from "test-utils";

let po: WorkspaceOverlayScrollModalPageObject;

describe("WorkspaceOverlayScrollModal", () => {
  beforeEach(() => {
    po = new WorkspaceOverlayScrollModalPageObject();
  });

  it("portals on document.body with inset full-viewport modal chrome above the playback dock", () => {
    po.renderWorkspaceOverlayScrollModal();

    const dialog = screen.getByRole("dialog");

    expect(dialog).toHaveClass(dialogStyles.popupAbovePlaybackDockModal);
    const backdrop = document.body.querySelector(
      `.${portalStyles.backdropAbovePlaybackDock}`,
    );
    expect(backdrop).not.toBeNull();
    expect(dialog.querySelector("[data-fmd-app-dialog-panel]")).toHaveClass(
      scrollModalStyles.modalAboveWorkspaceChrome,
    );
  });
});
