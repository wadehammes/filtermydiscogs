import { expect } from "@playwright/test";
import { e2eTrackTitle } from "src/tests/msw/e2eReleaseDetailData";
import { E2E_ALBUM_ONE } from "src/tests/msw/e2eSession.constants";
import { E2E_TAG_DESKTOP_ONLY } from "./e2eProjectTags.constants";
import { test } from "./fixtures/msw.fixture";
import {
  openDesktopPlaylistDrawer,
  selectE2ePlaylistInDrawer,
} from "./helpers/playlistDrawer";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated playlist drawer (MSW)", () => {
  test("opens the playlists panel and lists the default E2E playlist track", {
    tag: E2E_TAG_DESKTOP_ONLY,
  }, async ({ page }) => {
    await gotoReleasesWorkspace(page);
    await openDesktopPlaylistDrawer(page);
    await selectE2ePlaylistInDrawer(page);

    await expect(
      page.getByTestId("fmdPlaylistDrawerTrackItem").filter({
        hasText: e2eTrackTitle(E2E_ALBUM_ONE),
      }),
    ).toBeVisible({ timeout: 15_000 });
  });
});
