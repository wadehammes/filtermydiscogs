import { beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import dialogStyles from "src/components/AppDialog/AppDialog.module.css";
import releaseModalStyles from "src/components/ReleaseModal/ReleaseModal.module.css";
import { ReleaseModalPageObject } from "src/components/ReleaseModal/ReleaseModal.po";
import portalStyles from "src/styles/modules/base-ui-portal.module.css";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { act, fireEvent, screen, waitFor } from "test-utils";

const trackBTitle = "Never Gonna Give You Up (Instrumental)";

let po: ReleaseModalPageObject;

describe("ReleaseModal", () => {
  beforeEach(() => {
    po = new ReleaseModalPageObject();
  });

  it("renders nothing when closed", () => {
    po.renderReleaseModal({ isOpen: false });

    expect(screen.queryByTestId(po.testId)).not.toBeInTheDocument();
  });

  it("renders the dialog with release details when open", async () => {
    po.renderReleaseModal();

    expect(screen.getByTestId(po.testId)).toBeInTheDocument();
    const dialog = screen.getByRole("dialog");
    expect(dialog).toContainOneByRole("heading", {
      name: "Never Gonna Give You Up",
    });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseTracklist")).toBeInTheDocument();
    });

    expect(screen.getByText(trackBTitle)).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
  });

  it("calls onClose when Escape is pressed", async () => {
    const onClose = jest.fn();

    po.renderReleaseModal({ onClose });

    fireEvent.keyDown(screen.getByTestId(po.testId), { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when the backdrop is clicked", async () => {
    const onClose = jest.fn();
    const user = userEvent.setup();

    po.renderReleaseModal({ onClose });

    const backdrop = screen.getByTestId(`${po.testId}-backdrop`);
    await user.click(backdrop);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("when tracklist loading, shows the tracklist skeleton during the first fetch, then the tracklist", async () => {
    const releaseDetail = discogsReleaseJsonFactory.withTracklistAndVideos({
      id: 249504,
    });
    let resolveFetch!: (value: typeof releaseDetail) => void;

    po.mockApi.discogsRelease.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );

    po.renderReleaseModal();

    expect(
      screen.getByTestId("fmdReleaseTracklistSkeleton"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("fmdReleaseTracklist")).not.toBeInTheDocument();

    await act(async () => {
      resolveFetch(releaseDetail);
    });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseTracklist")).toBeInTheDocument();
    });
    expect(
      screen.queryByTestId("fmdReleaseTracklistSkeleton"),
    ).not.toBeInTheDocument();
  });

  it("when tracklist loading, does not leave the tracklist skeleton after closing and reopening the modal", async () => {
    const view = po.renderReleaseModal({ isOpen: true });

    await waitFor(() => {
      expect(screen.getByTestId("fmdReleaseTracklist")).toBeInTheDocument();
    });

    po.rerenderReleaseModal(view, { isOpen: false });
    po.rerenderReleaseModal(view, { isOpen: true });

    expect(
      screen.queryByTestId("fmdReleaseTracklistSkeleton"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("fmdReleaseTracklist")).toBeInTheDocument();
    expect(po.mockApi.discogsRelease).toHaveBeenCalledTimes(1);
  });

  it("when the playback overlay portal is mounted, body-portals on document.body above the bottom drawer", () => {
    po.renderReleaseModalInPlaybackShell({ aboveBottomDrawer: true });

    const dialog = screen.getByTestId(po.testId);
    const portal = screen.getByTestId("fmdPlaybackOverlayPortal");

    expect(portal).not.toContainElement(dialog);
    expect(dialog).toHaveClass(dialogStyles.popupAboveDrawerModal);
    expect(screen.getByTestId(`${po.testId}-backdrop`)).toHaveClass(
      portalStyles.backdropAboveDrawer,
    );
  });

  it("when opened above Collection Ask, uses the same modal shell width as the playback overlay path", () => {
    po.renderReleaseModal({
      aboveCollectionCommandPalette: true,
    });

    const dialog = screen.getByTestId(po.testId);

    expect(dialog).toHaveClass(dialogStyles.popupAboveCollectionCommandModal);
    expect(dialog.className).toContain(releaseModalStyles.modalWide);
    expect(screen.getByTestId(`${po.testId}-backdrop`)).toHaveClass(
      portalStyles.backdropAboveCollectionCommand,
    );
  });

  it("when opened above Collection Ask and the bottom drawer, keeps drawer shell and inner panel classes", () => {
    po.renderReleaseModal({
      aboveCollectionCommandPalette: true,
      aboveBottomDrawer: true,
    });

    const dialog = screen.getByTestId(po.testId);

    expect(dialog).toHaveClass(dialogStyles.popupAboveDrawerModal);
    expect(dialog.className).not.toContain(releaseModalStyles.modalWide);

    const innerPanel = document.querySelector("[data-fmd-app-dialog-panel]");

    expect(innerPanel?.className).toContain(releaseModalStyles.modal);
  });
});
