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

  it("renders nothing when closed", () => {
    po.renderWorkspaceOverlayScrollModal({ isOpen: false });

    expect(document.body).not.toContainAnyByRole("dialog");
  });

  it("portals on document.body with inset full-viewport modal chrome above the playback dock", () => {
    po.renderWorkspaceOverlayScrollModal();

    const dialog = screen.getByRole("dialog");

    expect(dialog).toHaveClass(dialogStyles.popupAbovePlaybackDockModal);
    expect(screen.getByTestId(`${po.testId}-backdrop`)).toHaveClass(
      portalStyles.backdropAbovePlaybackDock,
    );
    expect(dialog.querySelector("[data-fmd-app-dialog-panel]")).toHaveClass(
      scrollModalStyles.modalAboveWorkspaceChrome,
    );
  });

  it("when the global playback dock marker is present, keeps the dialog on document.body above the dock", () => {
    const dockMarker = document.createElement("div");
    dockMarker.setAttribute("data-global-playback-dock", "");
    document.body.appendChild(dockMarker);

    po.renderWorkspaceOverlayScrollModal();

    const dialog = screen.getByRole("dialog");
    expect(document.body).toContainElement(dialog);
    expect(screen.getByTestId(`${po.testId}-backdrop`)).toHaveClass(
      portalStyles.backdropAbovePlaybackDock,
    );

    dockMarker.remove();
  });
});
