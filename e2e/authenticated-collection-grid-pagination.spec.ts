import { COLLECTION_RELEASE_COUNT_STATUS_TEST_ID } from "src/constants/collectionGridPagination.constants";
import {
  buildE2eGridPaginationCollectionReleases,
  E2E_GRID_PAGINATION_RELEASE_COUNT,
} from "src/tests/msw/e2eCollectionData";
import { expect, test } from "./fixtures/msw.fixture";
import {
  e2eReleaseCards,
  expectNotOnLogin,
} from "./helpers/authenticatedExpectations";
import { dismissPostDeployOverlays } from "./helpers/deploymentUpdateToast";

test.describe("authenticated collection grid pagination (MSW)", () => {
  test.use({
    authenticatedE2eHandlerOptions: {
      releases: buildE2eGridPaginationCollectionReleases(),
      collectionDelayMs: 750,
    },
  });

  test("keeps ?page=2 after a refresh while Discogs pages are still loading", async ({
    page,
  }) => {
    await page.goto("/collection?page=2", { waitUntil: "load" });
    await expectNotOnLogin(page);
    await dismissPostDeployOverlays(page);

    await expect(
      page.getByTestId(COLLECTION_RELEASE_COUNT_STATUS_TEST_ID),
    ).toHaveText(`51–100 of ${E2E_GRID_PAGINATION_RELEASE_COUNT}`, {
      timeout: 30_000,
    });
    await expect(page).toHaveURL(/[?&]page=2(?:&|$)/);
    await expect(e2eReleaseCards(page)).toHaveCount(50);
  });
});
