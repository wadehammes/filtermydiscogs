import {
  E2E_ALBUM_ONE,
  E2E_ALBUM_THREE,
  E2E_ALBUM_TWO,
} from "src/tests/msw/e2eSession.constants";
import { expect, test } from "./fixtures/publicMsw.fixture";
import { expectNotOnLogin } from "./helpers/authenticatedExpectations";
import { gotoPublicDemoCrate } from "./helpers/publicCrate";
import { runPublicShareReleaseModalSmoke } from "./helpers/publicShareReleaseModalSmoke";
import { openPublicReleaseModalByTitle } from "./helpers/releaseModal";

test.describe("public shared crate (MSW)", () => {
  test("loads the demo public crate without login", async ({ page }) => {
    await gotoPublicDemoCrate(page);
    await expectNotOnLogin(page);
    await expect(
      page.getByRole("button", {
        name: `Open release details for ${E2E_ALBUM_ONE}`,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: `Open release details for ${E2E_ALBUM_TWO}`,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: `Open release details for ${E2E_ALBUM_THREE}`,
      }),
    ).toBeVisible();
  });

  test("opens the release modal with consumer-backed detail and a tracklist", async ({
    page,
  }) => {
    await gotoPublicDemoCrate(page);
    await runPublicShareReleaseModalSmoke(page, {
      albumTitle: E2E_ALBUM_ONE,
      openModal: () => openPublicReleaseModalByTitle(page, E2E_ALBUM_ONE),
    });
  });
});
