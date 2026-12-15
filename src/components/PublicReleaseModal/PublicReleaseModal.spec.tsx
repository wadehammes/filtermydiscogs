import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { ReactNode } from "react";
import dialogStyles from "src/components/AppDialog/AppDialog.module.css";
import { PlaybackPageShellProvider } from "src/components/PlaybackPageShell/PlaybackPageShell.context";
import { usePlaybackPageShellMountSetters } from "src/components/PlaybackPageShell/usePlaybackPageShellContext.hook";
import releaseModalStyles from "src/components/ReleaseModal/ReleaseModal.module.css";
import { ReleasePlaybackProvider } from "src/context/releasePlayback.context";
import portalStyles from "src/styles/modules/base-ui-portal.module.css";
import { releaseFactory } from "src/tests/factories/Release.factory";
import { setupDefaultTrackStatsApiMock } from "src/tests/mocks/setupDefaultTrackStatsApiMock";
import { render, screen } from "test-utils";
import { PublicReleaseModal } from "./PublicReleaseModal.component";

jest.mock("src/api/urls");

jest.mock(
  "src/components/PublicReleaseModalBody/PublicReleaseModalBody.component",
  () => ({
    PublicReleaseModalBody: () => null,
  }),
);

jest.mock(
  "src/components/PublicReleaseSummaryHero/PublicReleaseSummaryHero.component",
  () => ({
    PublicReleaseSummaryHero: () => (
      <h2 id="public-release-modal-title">Release</h2>
    ),
  }),
);

const PublicReleaseModalShellHost = ({ children }: { children: ReactNode }) => {
  const { setOverlayPortalElement } = usePlaybackPageShellMountSetters();

  return (
    <>
      {children}
      <div
        ref={setOverlayPortalElement}
        data-playback-overlay-portal
        data-testid="fmdPlaybackOverlayPortalHost"
      />
    </>
  );
};

describe("PublicReleaseModal", () => {
  beforeEach(() => {
    setupDefaultTrackStatsApiMock();
  });

  it("shell-portals with modalPublic width on the popup when a playback overlay portal is mounted", () => {
    const release = releaseFactory.withDisplayDefaults({
      instance_id: "instance-1",
      basic_information: { id: 1, title: "First Album" },
    });

    render(
      <ReleasePlaybackProvider>
        <PlaybackPageShellProvider scrollElement={null}>
          <PublicReleaseModalShellHost>
            <PublicReleaseModal isOpen release={release} onClose={jest.fn()} />
          </PublicReleaseModalShellHost>
        </PlaybackPageShellProvider>
      </ReleasePlaybackProvider>,
      { includeCollectionSync: false },
    );

    const dialog = screen.getByTestId("fmdPublicReleaseModal");

    expect(dialog).toHaveClass(dialogStyles.popupModalShell);
    expect(dialog.className).toContain(releaseModalStyles.modalPublic);
    expect(screen.getByTestId("fmdPublicReleaseModal-backdrop")).toHaveClass(
      portalStyles.backdropshellmodal,
    );
    expect(screen.getByTestId("fmdPlaybackOverlayPortalHost")).toContainElement(
      dialog,
    );
  });
});
