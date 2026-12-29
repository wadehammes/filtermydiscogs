import {
  E2E_RELEASE_TRACK_POSITION,
  e2eTrackPlayButtonLabel,
  e2eTrackRowTitle,
  e2eTrackRowTitleB,
} from "src/tests/msw/e2eReleaseDetailData";
import {
  E2E_ALBUM_ONE,
  E2E_DISCOGS_RELEASE_ID_ONE,
  E2E_TRACK_ONE,
  E2E_TRACK_TWO,
} from "src/tests/msw/e2eSession.constants";
import { formatTrackPositionTitle } from "src/utils/userTrack";
import { expect, test } from "./fixtures/authenticatedPublicShareMsw.fixture";
import { expectNotOnLogin } from "./helpers/authenticatedExpectations";
import {
  expectE2ePersistentIframeStaysMounted,
  expectE2eStartPlaybackThenDockNext,
} from "./helpers/crossSurfacePlayback";
import { dismissPostDeployOverlays } from "./helpers/deploymentUpdateToast";
import { expectE2eNowPlayingShowsPauseControl } from "./helpers/embedTransportSync";
import { gotoPublicDemoCrate } from "./helpers/publicCrate";
import {
  clickPublicPlaylistTrackMainRow,
  gotoPublicDemoPlaylist,
} from "./helpers/publicPlaylist";
import { gotoPublicReleaseListenPage } from "./helpers/publicReleaseListenPage";
import {
  closeReleaseModal,
  expectReleaseModalShowsE2eTracklist,
  openPublicReleaseModalByTitle,
  openReleaseModalByTitle,
  publicReleaseModal,
} from "./helpers/releaseModal";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated cross-surface playback (MSW + mock iframe)", () => {
  test.describe.configure({ timeout: 180_000 });

  test("keeps the persistent iframe alive across public and collection play surfaces", async ({
    page,
  }) => {
    const publicPlaylistTrackOne = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_ONE,
    );
    const publicPlaylistTrackTwo = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_TWO,
    );

    await test.step("signed-in collection shell", async () => {
      await gotoReleasesWorkspace(page);
      await expectNotOnLogin(page);
    });

    await test.step("public playlist row play then dock Next", async () => {
      await gotoPublicDemoPlaylist(page);
      await expectNotOnLogin(page);
      await clickPublicPlaylistTrackMainRow(page, publicPlaylistTrackOne);
      await expectE2eStartPlaybackThenDockNext(page, {
        nowPlayingAfterStart: publicPlaylistTrackOne,
        nowPlayingAfterNext: publicPlaylistTrackTwo,
      });
    });

    await test.step("public release listen row play then dock Next", async () => {
      await gotoPublicReleaseListenPage(page, E2E_DISCOGS_RELEASE_ID_ONE);
      await expectNotOnLogin(page);
      await clickPublicPlaylistTrackMainRow(
        page,
        e2eTrackRowTitle(E2E_ALBUM_ONE),
      );
      await expectE2eStartPlaybackThenDockNext(page, {
        nowPlayingAfterStart: e2eTrackRowTitle(E2E_ALBUM_ONE),
        nowPlayingAfterNext: e2eTrackRowTitleB(E2E_ALBUM_ONE),
      });
    });

    await test.step("public crate modal track then dock Next", async () => {
      await gotoPublicDemoCrate(page);
      await expectNotOnLogin(page);
      await openPublicReleaseModalByTitle(page, E2E_ALBUM_ONE);
      await publicReleaseModal(page)
        .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
        .click();
      await page.keyboard.press("Escape");
      await expect(publicReleaseModal(page)).toBeHidden({ timeout: 15_000 });
      await expectE2eStartPlaybackThenDockNext(page, {
        nowPlayingAfterStart: e2eTrackRowTitle(E2E_ALBUM_ONE),
        nowPlayingAfterNext: e2eTrackRowTitleB(E2E_ALBUM_ONE),
        includeHidden: true,
      });
    });

    await test.step("authenticated release modal track then dock Next", async () => {
      await gotoReleasesWorkspace(page);
      await dismissPostDeployOverlays(page);
      await openReleaseModalByTitle(page, E2E_ALBUM_ONE);
      await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
      await page
        .getByRole("button", { name: e2eTrackPlayButtonLabel(E2E_ALBUM_ONE) })
        .click();
      await closeReleaseModal(page);
      await expectE2eNowPlayingShowsPauseControl(page, { includeHidden: true });
      await expectE2eStartPlaybackThenDockNext(page, {
        nowPlayingAfterStart: e2eTrackRowTitle(E2E_ALBUM_ONE),
        nowPlayingAfterNext: e2eTrackRowTitleB(E2E_ALBUM_ONE),
        includeHidden: true,
      });
    });

    await expectE2ePersistentIframeStaysMounted(page);
  });
});
