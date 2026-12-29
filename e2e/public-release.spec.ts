import {
  NOW_PLAYING_REGION_LABEL,
  PUBLIC_RELEASE_PAGE_MAIN_LABEL,
} from "src/constants/accessibilityLabels.constants";
import {
  E2E_ALBUM_ONE,
  E2E_DISCOGS_RELEASE_ID_ONE,
} from "src/tests/msw/e2eSession.constants";
import { formatTrackPositionTitle } from "src/utils/userTrack";
import { expect, test } from "./fixtures/publicMsw.fixture";
import { expectNotOnLogin } from "./helpers/authenticatedExpectations";
import {
  expectE2eNowPlayingShowsPauseControl,
  expectE2eNowPlayingShowsPlayControl,
} from "./helpers/embedTransportSync";
import {
  expectE2ePlaybackDockDigControlsVisible,
  expectE2ePlaybackDockElapsedTimeEventuallyAtLeast,
} from "./helpers/playbackDockControls";
import { clickE2eNextTrack } from "./helpers/playbackQueueAdvance";
import { clickPublicPlaylistTrackMainRow } from "./helpers/publicPlaylist";

const publicReleaseTrackA = formatTrackPositionTitle(
  "A",
  `${E2E_ALBUM_ONE} (E2E Track A)`,
);
const publicReleaseTrackB = formatTrackPositionTitle(
  "B",
  `${E2E_ALBUM_ONE} (E2E Track B)`,
);

const gotoPublicRelease = async (
  page: Parameters<typeof expectNotOnLogin>[0],
) => {
  await page.goto(`/release/${E2E_DISCOGS_RELEASE_ID_ONE}`, {
    waitUntil: "load",
  });
  await expectNotOnLogin(page);
  await expect(
    page.getByRole("main", { name: PUBLIC_RELEASE_PAGE_MAIN_LABEL }),
  ).toBeVisible({ timeout: 30_000 });
};

test.describe("public release listen page (MSW)", () => {
  test("loads a catalog release without login and plays all", async ({
    page,
  }) => {
    await page.goto(`/release/${E2E_DISCOGS_RELEASE_ID_ONE}`, {
      waitUntil: "load",
    });
    await expectNotOnLogin(page);
    await expect(
      page.getByRole("main", { name: PUBLIC_RELEASE_PAGE_MAIN_LABEL }),
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByRole("heading", { level: 1, name: E2E_ALBUM_ONE }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Play All" }).click();
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:02");
  });

  test("clicking a public release track starts that track", async ({
    page,
  }) => {
    await gotoPublicRelease(page);
    await clickPublicPlaylistTrackMainRow(page, publicReleaseTrackB);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(publicReleaseTrackB, { timeout: 30_000 });
    await expectE2ePlaybackDockDigControlsVisible(page);
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:01");
  });

  test("clicking another public release track switches now-playing to that track", async ({
    page,
  }) => {
    await gotoPublicRelease(page);
    await clickPublicPlaylistTrackMainRow(page, publicReleaseTrackA);
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(publicReleaseTrackA, { timeout: 30_000 });

    await clickPublicPlaylistTrackMainRow(page, publicReleaseTrackB);
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(publicReleaseTrackB, { timeout: 30_000 });
    await expectE2eNowPlayingShowsPauseControl(page);
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:01");
  });

  test("clicking the active public release track pauses instead of restarting", async ({
    page,
  }) => {
    await gotoPublicRelease(page);
    await clickPublicPlaylistTrackMainRow(page, publicReleaseTrackA);
    await expectE2eNowPlayingShowsPauseControl(page);

    await clickPublicPlaylistTrackMainRow(page, publicReleaseTrackA);
    await expectE2eNowPlayingShowsPlayControl(page);
  });

  test("after Play All, Next starts the following public release track", async ({
    page,
  }) => {
    await gotoPublicRelease(page);
    await page.getByRole("button", { name: "Play All" }).click();
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(publicReleaseTrackA, { timeout: 30_000 });

    await clickE2eNextTrack(page);
    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toContainText(publicReleaseTrackB, { timeout: 30_000 });
    await expectE2ePlaybackDockElapsedTimeEventuallyAtLeast(page, "0:01");
  });

  test("invalid release id shows not found", async ({ page }) => {
    await page.goto("/release/not-a-release-id");

    await expect(
      page.getByRole("heading", { name: "Release not found" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Return to home" }),
    ).toBeVisible();
  });
});
