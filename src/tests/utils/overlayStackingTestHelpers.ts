import { expect } from "@jest/globals";
import dialogStyles from "src/components/AppDialog/AppDialog.module.css";
import portalStyles from "src/styles/modules/base-ui-portal.module.css";
import { screen } from "test-utils";

export const WORKSPACE_OVERLAY_FORM_DIALOG_Z_INDEX =
  "calc(var(--z-10-bottom-drawer) + 5)";

export const getEffectiveZIndex = (element: HTMLElement): string => {
  if (element.style.zIndex) {
    return element.style.zIndex;
  }

  const computed = window.getComputedStyle(element).zIndex;
  return computed === "auto" ? "" : computed;
};

export const expectOverlayNodeUserVisible = (node: HTMLElement) => {
  expect(node).toBeInTheDocument();
  expect(document.body.contains(node)).toBe(true);
  const computed = window.getComputedStyle(node);
  expect(computed.visibility).not.toBe("hidden");
  expect(computed.display).not.toBe("none");
};

export const expectWorkspaceOverlayFormDialogVisible = (testId: string) => {
  const dialog = screen.getByTestId(testId);
  expect(dialog).toHaveClass(dialogStyles.popupAboveWorkspaceOverlay);
  const backdrop = screen.queryByTestId(`${testId}-backdrop`);
  if (backdrop instanceof HTMLElement) {
    expect(backdrop).toHaveClass(portalStyles.backdropAboveWorkspaceOverlay);
  }
  expectOverlayNodeUserVisible(dialog);

  const releaseModal = screen.queryByTestId("fmdReleaseModal");
  if (releaseModal instanceof HTMLElement) {
    expect(releaseModal.contains(dialog)).toBe(false);
  }
};
