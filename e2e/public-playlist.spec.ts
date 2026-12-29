import { NOW_PLAYING_REGION_LABEL } from "src/constants/accessibilityLabels.constants";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_TITLE } from "src/constants/publicPlaylist.constants";
import { E2E_RELEASE_TRACK_POSITION } from "src/tests/msw/e2eReleaseDetailData";
import {
  createE2ePartialThenRemainderReleaseBatchHandler,
  createE2eTransient503ThenOkReleaseBatchHandler,
} from "src/tests/msw/e2eReleaseHandlers";
import {
  E2E_ALBUM_ONE,
  E2E_DISCOGS_RELEASE_ID_THREE,
  E2E_DISCOGS_RELEASE_ID_TWO,
  E2E_TRACK_ONE,
  E2E_TRACK_THREE,
  E2E_TRACK_TWO,
} from "src/tests/msw/e2eSession.constants";
import { createE2eDemoPublicPlaylistDistinctUploadsHandlers } from "src/tests/msw/handlers/publicPlaylist";
import { formatTrackPositionTitle } from "src/utils/userTrack";
import { expect, test } from "./fixtures/publicMsw.fixture";
import { expectNotOnLogin } from "./helpers/authenticatedExpectations";
import {
  stubE2eDemoPublicPlaylistMissingDisplayArt,
  waitForDiscogsReleaseBatch503ThenSuccess,
  waitForDiscogsReleaseBatchPosts,
} from "./helpers/discogsReleaseBatchResilience";
import {
  expectE2eNowPlayingShowsPauseControl,
  expectE2eNowPlayingShowsPlayControl,
} from "./helpers/embedTransportSync";
import {
  expectE2eMockEmbedVideoId,
  expectE2ePersistentEmbedSrcWithoutUrlAutoplay,
} from "./helpers/embedWatchdog";
import {
  expectE2ePlaybackDockDigControlsVisible,
  expectE2ePlaybackDockElapsedTime,
  expectE2ePlaybackDockElapsedTimeEventuallyAtLeast,
  expectE2ePlaybackDockScrubVisible,
} from "./helpers/playbackDockControls";
import {
  clickE2eNextTrack,
  expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance,
  expectE2ePlaybackReadyAfterQueueAdvance,
  stubE2eAlbumYoutubeVideoIds,
} from "./helpers/playbackQueueAdvance";
import {
  clickActivePublicPlaylistTrackMainRow,
  clickPublicPlaylistTrackMainRow,
  gotoPublicDemoPlaylist,
  publicPlaylistTrackItemWithTitle,
  stubE2eDemoPublicPlaylistDistinctRowUploads,
  waitForPublicPlaylistApi,
} from "./helpers/publicPlaylist";
import { runPublicShareReleaseModalSmoke } from "./helpers/publicShareReleaseModalSmoke";
import { openPublicReleaseModalByArtwork } from "./helpers/releaseModal";

test.describe("public shared playlist (MSW)", () => {
  test("loads the demo public playlist without login", async ({ page }) => {
    await gotoPublicDemoPlaylist(page);
    await expectNotOnLogin(page);
    await expect(
      page.getByRole("list", {
        name: `${LOGIN_DEMO_PUBLIC_PLAYLIST_TITLE} tracklist`,
      }),
    ).toBeVisible();
    await expect(
      page.getByText(
        formatTrackPositionTitle(E2E_RELEASE_TRACK_POSITION, E2E_TRACK_ONE),
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Learn more" }),
    ).toHaveAttribute("href", "/about");
  });

  test("opens the release modal from track artwork with publicShare detail", async ({
    page,
  }) => {
    await gotoPublicDemoPlaylist(page);
    await runPublicShareReleaseModalSmoke(page, {
      albumTitle: E2E_ALBUM_ONE,
      openModal: () => openPublicReleaseModalByArtwork(page, E2E_ALBUM_ONE),
    });
  });

  test("report wrong video opens the skip report dialog from a track row", async ({
    page,
  }) => {
    await gotoPublicDemoPlaylist(page);
    const trackRow = publicPlaylistTrackItemWithTitle(
      page,
      formatTrackPositionTitle(E2E_RELEASE_TRACK_POSITION, E2E_TRACK_ONE),
    );
    await trackRow.hover();
    await trackRow.getByRole("button", { name: "Report" }).click();
    await expect(
      page.getByRole("dialog", { name: "Report skip error" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(
      page.getByRole("dialog", { name: "Report skip error" }),
    ).toHaveCount(0);
  });

  test("starts playback from Play All without a provider error", async ({
    page,
  }) => {
    await gotoPublicDemoPlaylist(page);
    await page.getByRole("button", { name: "Play All" }).click();

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePersistentEmbedSrcWithoutUrlAutoplay(page);
    await expectE2ePlaybackDockDigControlsVisible(page);
    await expectE2ePlaybackDockElapsedTime(page, "0:01");
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02");
  });

  test("first row play advances dock elapsed while audio starts", async ({
    page,
  }) => {
    await gotoPublicDemoPlaylist(page);
    const trackOneLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_ONE,
    );

    await clickPublicPlaylistTrackMainRow(page, trackOneLabel);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePlaybackDockDigControlsVisible(page);
    await expectE2ePlaybackDockElapsedTime(page, "0:01");
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02");
  });

  test("rapid row clicks without waiting land on the last clicked track", async ({
    page,
  }) => {
    await gotoPublicDemoPlaylist(page);
    const trackOneLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_ONE,
    );
    const trackTwoLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_TWO,
    );
    const trackThreeLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_THREE,
    );

    await clickPublicPlaylistTrackMainRow(page, trackOneLabel);
    await clickPublicPlaylistTrackMainRow(page, trackThreeLabel);
    await clickPublicPlaylistTrackMainRow(page, trackTwoLabel);

    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(trackTwoLabel, { timeout: 30_000 });
  });

  test("clicking another playlist row while playing switches now-playing to that track", async ({
    page,
  }) => {
    await gotoPublicDemoPlaylist(page);
    const trackOneLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_ONE,
    );
    const trackTwoLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_TWO,
    );

    await clickPublicPlaylistTrackMainRow(page, trackOneLabel);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(trackOneLabel);

    await clickPublicPlaylistTrackMainRow(page, trackTwoLabel);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(trackTwoLabel);
    await expectE2ePlaybackDockDigControlsVisible(page);
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:01");
  });

  test("clicking another playlist row loads that row's upload", async ({
    page,
    network,
  }) => {
    stubE2eDemoPublicPlaylistDistinctRowUploads(network);
    const playlistEnrich = waitForPublicPlaylistApi(page);
    await gotoPublicDemoPlaylist(page);
    await playlistEnrich;
    const trackOneLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_ONE,
    );
    const trackTwoLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_TWO,
    );

    await clickPublicPlaylistTrackMainRow(page, trackOneLabel);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(trackOneLabel);
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normal);

    await clickPublicPlaylistTrackMainRow(page, trackTwoLabel);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(trackTwoLabel);
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).not.toContainText(trackOneLabel);
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
  });

  test("clicking a second playlist row on another upload shows elapsed time and the scrubber", async ({
    page,
    network,
  }) => {
    stubE2eAlbumYoutubeVideoIds(network, {
      albumTwoYoutubeVideoId: E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    });
    network.use(...createE2eDemoPublicPlaylistDistinctUploadsHandlers());

    await gotoPublicDemoPlaylist(page);
    const trackOneLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_ONE,
    );
    const trackTwoLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_TWO,
    );

    await clickPublicPlaylistTrackMainRow(page, trackOneLabel);

    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePlaybackDockScrubVisible(page);
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:01");
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normal);

    await clickPublicPlaylistTrackMainRow(page, trackTwoLabel);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(trackTwoLabel);
    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2eMockEmbedVideoId(page, E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    await expectE2ePlaybackDockScrubVisible(page);
    await expect(
      page.getByTestId("fmdPlaybackDockTimeLabel").getByText("3:00", {
        exact: true,
      }),
    ).toBeVisible({ timeout: 15_000 });
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  });

  test("clicking the active playlist row pauses instead of restarting playback", async ({
    page,
  }) => {
    await gotoPublicDemoPlaylist(page);
    const trackOneLabel = formatTrackPositionTitle(
      E2E_RELEASE_TRACK_POSITION,
      E2E_TRACK_ONE,
    );

    await page.getByRole("button", { name: "Play All" }).click();
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);

    await clickActivePublicPlaylistTrackMainRow(page);

    await expectE2eNowPlayingShowsPlayControl(page);
    await expect(
      publicPlaylistTrackItemWithTitle(page, trackOneLabel),
    ).toHaveAttribute("data-playlist-track-active", "");
  });

  test("after Play All, Next track advances elapsed time on the shared demo upload", async ({
    page,
  }) => {
    await gotoPublicDemoPlaylist(page);
    await page.getByRole("button", { name: "Play All" }).click();

    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);

    await clickE2eNextTrack(page);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(
      formatTrackPositionTitle(E2E_RELEASE_TRACK_POSITION, E2E_TRACK_TWO),
    );

    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  });

  test("after Play All, two Next track steps advance elapsed on the shared demo upload", async ({
    page,
  }) => {
    await gotoPublicDemoPlaylist(page);
    await page.getByRole("button", { name: "Play All" }).click();

    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);

    await clickE2eNextTrack(page);
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(
      formatTrackPositionTitle(E2E_RELEASE_TRACK_POSITION, E2E_TRACK_TWO),
    );
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);

    await clickE2eNextTrack(page);
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(
      formatTrackPositionTitle(E2E_RELEASE_TRACK_POSITION, E2E_TRACK_THREE),
    );
    await expectE2ePlaybackReadyAfterQueueAdvance(page);
    await expectE2eDockElapsedAdvancesFromLowAfterQueueAdvance(page);
  });

  test("posts a follow-up batch after a partial release map", async ({
    page,
    network,
  }) => {
    stubE2eDemoPublicPlaylistMissingDisplayArt(network);
    network.use(createE2ePartialThenRemainderReleaseBatchHandler());

    const multiIdBatch = page.waitForRequest(
      (request) => {
        if (
          !request.url().includes("/api/release/batch") ||
          request.method() !== "POST"
        ) {
          return false;
        }

        const ids = (
          JSON.parse(request.postData() ?? "{}") as { ids?: string[] }
        ).ids;

        return (ids?.length ?? 0) > 1;
      },
      { timeout: 45_000 },
    );
    const remainderDiscogsIds = new Set([
      String(E2E_DISCOGS_RELEASE_ID_TWO),
      String(E2E_DISCOGS_RELEASE_ID_THREE),
    ]);
    const remainderBatch = page.waitForRequest(
      (request) => {
        if (
          !request.url().includes("/api/release/batch") ||
          request.method() !== "POST"
        ) {
          return false;
        }

        const ids = (
          JSON.parse(request.postData() ?? "{}") as { ids?: string[] }
        ).ids;

        if (!ids || ids.length === 0) {
          return false;
        }

        return ids.every((id) => remainderDiscogsIds.has(id));
      },
      { timeout: 45_000 },
    );

    await gotoPublicDemoPlaylist(page);

    await Promise.all([multiIdBatch, remainderBatch]);

    await expect(
      page.getByRole("list", {
        name: `${LOGIN_DEMO_PUBLIC_PLAYLIST_TITLE} tracklist`,
      }),
    ).toBeVisible();
  });

  test("hydrates art after transient 503 on release batch", async ({
    page,
    network,
  }) => {
    stubE2eDemoPublicPlaylistMissingDisplayArt(network);
    network.use(createE2eTransient503ThenOkReleaseBatchHandler(0));

    const batchRetrySequence = waitForDiscogsReleaseBatch503ThenSuccess(page);
    const batchPosts = waitForDiscogsReleaseBatchPosts(page, 2);

    await gotoPublicDemoPlaylist(page);

    await batchRetrySequence;
    await batchPosts;

    await page.getByRole("button", { name: "Play All" }).click();

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toBeVisible({ timeout: 30_000 });
  });
});
