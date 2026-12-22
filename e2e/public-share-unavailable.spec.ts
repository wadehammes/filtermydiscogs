import {
  PUBLIC_CRATE_SHARE_UNAVAILABLE_MAIN_LABEL,
  PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL,
} from "src/constants/accessibilityLabels.constants";
import { LOGIN_DEMO_PUBLIC_CRATE_TITLE } from "src/constants/publicCrate.constants";
import {
  PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL,
  PUBLIC_SHARE_UNAVAILABLE_SAMPLE_LINK,
  publicShareUnavailableHeading,
} from "src/constants/publicShareUnavailable.constants";
import { expect, test } from "./fixtures/publicMsw.fixture";
import { expectLoginLanding } from "./helpers/authenticatedExpectations";

test.describe("public share unavailable (MSW)", () => {
  test("unknown crate id shows the unavailable crate page", async ({
    page,
  }) => {
    await page.goto("/crate/00000000-0000-4000-8000-000000000000");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: publicShareUnavailableHeading("crate"),
      }),
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByRole("main", {
        name: PUBLIC_CRATE_SHARE_UNAVAILABLE_MAIN_LABEL,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", {
        name: PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL,
      }),
    ).toBeVisible();
    await page
      .getByRole("link", {
        name: PUBLIC_SHARE_UNAVAILABLE_SAMPLE_LINK.crate.sampleLinkLabel,
      })
      .click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: LOGIN_DEMO_PUBLIC_CRATE_TITLE,
      }),
    ).toBeVisible({ timeout: 30_000 });
  });

  test("unknown playlist id shows the unavailable playlist page", async ({
    page,
  }) => {
    await page.goto("/playlist/00000000-0000-4000-8000-000000000000");

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: publicShareUnavailableHeading("playlist"),
      }),
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByRole("main", {
        name: PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL,
      }),
    ).toBeVisible();
    await page
      .getByRole("link", { name: PUBLIC_SHARE_UNAVAILABLE_HOME_LINK_LABEL })
      .click();
    await expectLoginLanding(page);
  });
});
