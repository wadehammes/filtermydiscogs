import { PUBLIC_RELEASE_PAGE_MAIN_LABEL } from "src/constants/accessibilityLabels.constants";
import {
  E2E_ALBUM_ONE,
  E2E_DISCOGS_RELEASE_ID_ONE,
} from "src/tests/msw/e2eSession.constants";
import { expect, test } from "./fixtures/publicMsw.fixture";
import { expectNotOnLogin } from "./helpers/authenticatedExpectations";
import { expectE2ePlaybackDockElapsedTimeEventuallyAtLeast } from "./helpers/playbackDockControls";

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
