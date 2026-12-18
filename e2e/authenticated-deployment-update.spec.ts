import { buildWhatsNewLastSeenStorageKey } from "src/constants/storageKeys";
import {
  WHATS_NEW_LATEST_VERSION,
  WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY,
} from "src/constants/whatsNew.constants";
import { authStatusFactory } from "src/tests/factories/AuthStatus.factory";
import { E2E_SERVER_LATEST_BUILD_VERSION } from "src/tests/msw/e2eBuildVersion.constants";
import { E2E_ALBUM_ONE } from "src/tests/msw/e2eSession.constants";
import { createDefaultBuildVersionApiHandlers } from "src/tests/msw/handlers/buildVersion";
import { expect, test } from "./fixtures/msw.fixture";
import {
  e2eReleaseCards,
  expectE2eCollectionLoaded,
  expectNotOnLogin,
} from "./helpers/authenticatedExpectations";
import {
  dismissPostDeployOverlays,
  expectDeploymentUpdateToast,
  refreshFromDeploymentUpdateToast,
} from "./helpers/deploymentUpdateToast";
import { gotoReleasesWorkspace } from "./helpers/releasesWorkspace";

const e2eAuthUserId = authStatusFactory.authenticated().userId ?? "123";

test.describe("authenticated deployment update toast (MSW)", () => {
  test.beforeEach(async ({ network }) => {
    await network.use(
      ...createDefaultBuildVersionApiHandlers({
        version: E2E_SERVER_LATEST_BUILD_VERSION,
      }),
    );
  });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(
      ({ storageKey, version }) => {
        localStorage.setItem(storageKey, version);
      },
      {
        storageKey: buildWhatsNewLastSeenStorageKey(e2eAuthUserId),
        version: WHATS_NEW_LATEST_VERSION,
      },
    );
  });

  test("refresh keeps the session and paints the collection workspace", async ({
    page,
  }) => {
    await gotoReleasesWorkspace(page, { dismissPostDeployOverlays: false });
    await expectDeploymentUpdateToast(page);

    const reloadDone = page.waitForLoadState("load");
    await refreshFromDeploymentUpdateToast(page);
    await reloadDone;

    await expect(page).toHaveURL(/\/collection/, { timeout: 60_000 });
    await expectNotOnLogin(page);
    await expect(page.locator(".appRoot")).not.toBeEmpty({ timeout: 60_000 });
    await dismissPostDeployOverlays(page);
    await expectE2eCollectionLoaded(page);
    await expect(
      e2eReleaseCards(page).filter({ hasText: E2E_ALBUM_ONE }),
    ).toBeVisible();

    const whatsNewIntent = await page.evaluate((key) => {
      return sessionStorage.getItem(key);
    }, WHATS_NEW_OPEN_AFTER_RELOAD_SESSION_KEY);
    expect(whatsNewIntent).toBeNull();
  });
});
