import { E2E_ALBUM_ONE } from "src/tests/msw/e2eSession.constants";
import { expect, test } from "./fixtures/msw.fixture";
import { releaseCardByAlbum } from "./helpers/releaseCrateMenu";
import {
  closeReleaseModal,
  expectReleaseModalShowsE2eTracklist,
  openReleaseModalFromCard,
  releaseModal,
} from "./helpers/releaseModal";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

test.describe("authenticated release modal history (MSW)", () => {
  test.beforeEach(async ({ page }) => {
    await gotoReleasesWorkspace(page);
  });

  test("escape closes the release modal and leaves the collection visible", async ({
    page,
  }) => {
    const card = releaseCardByAlbum(page, E2E_ALBUM_ONE);
    await openReleaseModalFromCard(page, card, E2E_ALBUM_ONE);
    await expectReleaseModalShowsE2eTracklist(page, E2E_ALBUM_ONE);
    await closeReleaseModal(page);
    await expect(page).toHaveURL(/\/collection/);
    await expect(releaseCardByAlbum(page, E2E_ALBUM_ONE)).toBeVisible();
  });

  test("browser back closes the release modal instead of leaving collection", async ({
    page,
  }) => {
    const card = releaseCardByAlbum(page, E2E_ALBUM_ONE);
    await openReleaseModalFromCard(page, card, E2E_ALBUM_ONE);
    await expect(releaseModal(page)).toBeVisible();
    await expect(page).toHaveURL(/instance=/);
    await page.goBack();
    await expect(releaseModal(page)).toBeHidden({ timeout: 15_000 });
    await expect(page).toHaveURL(/\/collection/);
    await expect(releaseCardByAlbum(page, E2E_ALBUM_ONE)).toBeVisible();
  });
});
