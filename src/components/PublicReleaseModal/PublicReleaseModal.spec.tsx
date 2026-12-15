import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import dialogStyles from "src/components/AppDialog/AppDialog.module.css";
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

describe("PublicReleaseModal", () => {
  beforeEach(() => {
    setupDefaultTrackStatsApiMock();
  });

  it("body-portals above the playback dock with modalPublic width on the popup", () => {
    const release = releaseFactory.withDisplayDefaults({
      instance_id: "instance-1",
      basic_information: { id: 1, title: "First Album" },
    });

    render(
      <ReleasePlaybackProvider>
        <PublicReleaseModal isOpen release={release} onClose={jest.fn()} />
      </ReleasePlaybackProvider>,
      { includeCollectionSync: false },
    );

    const dialog = screen.getByTestId("fmdPublicReleaseModal");

    expect(dialog).toHaveClass(dialogStyles.popupAbovePlaybackDockModal);
    expect(dialog.className).toContain(releaseModalStyles.modalPublic);
    expect(screen.getByTestId("fmdPublicReleaseModal-backdrop")).toHaveClass(
      portalStyles.backdropAbovePlaybackDock,
    );
  });
});
