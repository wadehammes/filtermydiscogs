import { expect, type TestInfo } from "@playwright/test";
import { LOGIN_DEMO_PUBLIC_CRATE_PATH } from "src/constants/publicCrate.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_PATH } from "src/constants/publicPlaylist.constants";
import { E2E_TAG_FULL_SUITE } from "./e2eProjectTags.constants";
import { E2E_A11Y_ROUTE_AUDIT_TEST_TIMEOUT_MS } from "./e2eTimeouts.constants";
import { test as browserTest } from "./fixtures/browser.fixture";
import { test as mswTest } from "./fixtures/msw.fixture";
import { test as publicMswTest } from "./fixtures/publicMsw.fixture";
import {
  expectE2eCollectionLoaded,
  expectE2eCratesHubReady,
  expectE2eDashboardLoaded,
  expectE2eSettingsPageReady,
  expectLoginLanding,
} from "./helpers/authenticatedExpectations";
import {
  type AxeRouteAuditResult,
  auditAxeOnPage,
  formatAxeRouteAuditReport,
} from "./helpers/axeAudit";
import { gotoPublicDemoCrate } from "./helpers/publicCrate";
import {
  expectAboutPageReady,
  expectLegalPageReady,
} from "./helpers/publicMarketingPages";
import { gotoPublicDemoPlaylist } from "./helpers/publicPlaylist";

const attachAxeAudit = async (
  testInfo: TestInfo,
  label: string,
  results: AxeRouteAuditResult[],
) => {
  const report = formatAxeRouteAuditReport(results);
  await testInfo.attach(`axe-audit-${label}.json`, {
    body: JSON.stringify(results, null, 2),
    contentType: "application/json",
  });
  await testInfo.attach(`axe-audit-${label}.txt`, {
    body: report,
    contentType: "text/plain",
  });
  const total = results.reduce((sum, row) => sum + row.violationCount, 0);
  console.log(`\n${report}\n`);

  if (process.env.A11Y_AUDIT_STRICT === "1") {
    expect(total, report).toBe(0);
  }
};

browserTest.describe("axe route audit — public shell", () => {
  browserTest.describe.configure({
    timeout: E2E_A11Y_ROUTE_AUDIT_TEST_TIMEOUT_MS,
  });
  browserTest(
    "reports violations on marketing and error routes",
    { tag: E2E_TAG_FULL_SUITE },
    async ({ page }, testInfo) => {
      const results: AxeRouteAuditResult[] = [];

      await browserTest.step("/", async () => {
        await page.goto("/");
        await expectLoginLanding(page);
        results.push(await auditAxeOnPage(page, "/"));
      });

      await browserTest.step("/about", async () => {
        await page.goto("/about");
        await expectAboutPageReady(page);
        results.push(await auditAxeOnPage(page, "/about"));
      });

      await browserTest.step("/legal", async () => {
        await page.goto("/legal");
        await expectLegalPageReady(page);
        results.push(await auditAxeOnPage(page, "/legal"));
      });

      await browserTest.step("404", async () => {
        await page.goto("/no-such-route-for-e2e");
        results.push(
          await auditAxeOnPage(page, "/no-such-route-for-e2e (404)"),
        );
      });

      await attachAxeAudit(testInfo, "public-shell", results);
    },
  );
});

publicMswTest.describe("axe route audit — public share", () => {
  publicMswTest.describe.configure({
    timeout: E2E_A11Y_ROUTE_AUDIT_TEST_TIMEOUT_MS,
  });
  publicMswTest(
    "reports violations on demo crate and playlist",
    { tag: E2E_TAG_FULL_SUITE },
    async ({ page }, testInfo) => {
      const results: AxeRouteAuditResult[] = [];

      await publicMswTest.step(LOGIN_DEMO_PUBLIC_CRATE_PATH, async () => {
        await gotoPublicDemoCrate(page);
        results.push(await auditAxeOnPage(page, LOGIN_DEMO_PUBLIC_CRATE_PATH));
      });

      await publicMswTest.step(LOGIN_DEMO_PUBLIC_PLAYLIST_PATH, async () => {
        await gotoPublicDemoPlaylist(page);
        results.push(
          await auditAxeOnPage(page, LOGIN_DEMO_PUBLIC_PLAYLIST_PATH),
        );
      });

      await attachAxeAudit(testInfo, "public-share", results);
    },
  );
});

mswTest.describe("axe route audit — authenticated app", () => {
  mswTest.describe.configure({
    timeout: E2E_A11Y_ROUTE_AUDIT_TEST_TIMEOUT_MS,
  });
  mswTest(
    "reports violations on signed-in surfaces",
    { tag: E2E_TAG_FULL_SUITE },
    async ({ page }, testInfo) => {
      const results: AxeRouteAuditResult[] = [];

      await mswTest.step("/collection", async () => {
        await page.goto("/collection");
        await expectE2eCollectionLoaded(page);
        results.push(await auditAxeOnPage(page, "/collection"));
      });

      await mswTest.step("/dashboard", async () => {
        await page.goto("/dashboard");
        await expectE2eDashboardLoaded(page);
        results.push(await auditAxeOnPage(page, "/dashboard"));
      });

      await mswTest.step("/settings", async () => {
        await page.goto("/settings?section=playback");
        await expectE2eSettingsPageReady(page);
        results.push(await auditAxeOnPage(page, "/settings?section=playback"));
      });

      await mswTest.step("/crates", async () => {
        await page.goto("/crates");
        await expectE2eCratesHubReady(page);
        results.push(await auditAxeOnPage(page, "/crates"));
      });

      await attachAxeAudit(testInfo, "authenticated", results);
    },
  );
});
