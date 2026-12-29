import { NOW_PLAYING_REGION_LABEL } from "src/constants/accessibilityLabels.constants";
import { E2E_ALBUM_ONE } from "src/tests/msw/e2eSession.constants";
import { E2E_ROUTE_READY_TIMEOUT_MS } from "./e2eTimeouts.constants";
import { expect, test } from "./fixtures/msw.fixture";
import {
  addAllPlayableTracksToQueueFromReleaseModal,
  closeReleaseModal,
  expectReleaseModalShowsE2eTracklist,
  openReleaseModalByTitle,
} from "./helpers/releaseModal";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated release playback queue (MSW)", () => {
  test("add all to queue from the release modal enqueues tracks", async ({
    page,
  }) => {
    await gotoReleasesWorkspace(page);
    await openReleaseModalByTitle(page, E2E_ALBUM_ONE);

    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await addAllPlayableTracksToQueueFromReleaseModal(page);
    await closeReleaseModal(page);

    await expect(
      page.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
    ).toBeVisible({ timeout: E2E_ROUTE_READY_TIMEOUT_MS });
  });
});
