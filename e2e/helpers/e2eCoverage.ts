import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Page, TestInfo } from "@playwright/test";
import {
  E2E_COVERAGE_BROWSER_DIR,
  isE2eCoverageEnabled,
} from "../e2eCoverage.constants";

export const startE2eBrowserCoverage = async (page: Page): Promise<void> => {
  if (!isE2eCoverageEnabled()) {
    return;
  }

  await page.coverage.startJSCoverage({ resetOnNavigation: false });
};

export const stopE2eBrowserCoverage = async ({
  page,
  testInfo,
}: {
  page: Page;
  testInfo: TestInfo;
}): Promise<void> => {
  if (!isE2eCoverageEnabled()) {
    return;
  }

  const coverage = await page.coverage.stopJSCoverage();
  const outputDir = path.resolve(E2E_COVERAGE_BROWSER_DIR);
  mkdirSync(outputDir, { recursive: true });

  const filename = `${testInfo.project.name}-${testInfo.workerIndex}-${testInfo.testId}.json`;
  writeFileSync(path.join(outputDir, filename), JSON.stringify(coverage));
};
