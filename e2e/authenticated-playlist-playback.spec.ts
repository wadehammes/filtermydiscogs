import type { Page } from "@playwright/test";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID } from "src/tests/msw/e2ePlaylist.constants";
import { E2E_TAG_DESKTOP_ONLY } from "./e2eProjectTags.constants";
import { expect, test } from "./fixtures/msw.fixture";
import { expectE2eNowPlayingShowsPauseControl } from "./helpers/embedTransportSync";
import {
  expectE2ePersistentEmbedSrcMatches,
  stubE2eReleaseDetailWithYoutubeVideoId,
} from "./helpers/embedWatchdog";
import {
  expectE2ePlaybackDockElapsedTime,
  expectE2ePlaybackDockElapsedTimeEventuallyAtLeast,
} from "./helpers/playbackDockControls";
import {
  openDesktopPlaylistDrawer,
  playE2ePlaylistFromDrawerFooter,
  playE2ePlaylistTrackFromRow,
  selectE2ePlaylistInDrawer,
} from "./helpers/playlistDrawer";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated playlist playback (MSW + mock iframe)", () => {
  test.describe.configure({ timeout: 60_000 });

  const openE2ePlaylistDrawer = async (page: Page) => {
    await gotoReleasesWorkspace(page);
    await openDesktopPlaylistDrawer(page);
    await selectE2ePlaylistInDrawer(page);
  };

  test("plays from the row when the track has a stale saved youtube_id but is in collection", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await openE2ePlaylistDrawer(page);
    await playE2ePlaylistTrackFromRow(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePersistentEmbedSrcMatches(
      page,
      new RegExp(E2E_EMBED_MOCK_VIDEO_IDS.normal),
    );
    await expect(
      page.getByTestId("fmdPersistentYoutubeIframe"),
    ).not.toHaveAttribute(
      "src",
      new RegExp(E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID),
    );
    await expectE2ePlaybackDockElapsedTime(page, "0:01");
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02");
  });

  test("plays from the footer when the track has a stale saved youtube_id but is in collection", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page, network }) => {
    await stubE2eReleaseDetailWithYoutubeVideoId(
      network,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    await openE2ePlaylistDrawer(page);
    await playE2ePlaylistFromDrawerFooter(page);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePersistentEmbedSrcMatches(
      page,
      new RegExp(E2E_EMBED_MOCK_VIDEO_IDS.normal),
    );
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02");
  });
});
