import { test as base, expect } from "@playwright/test";
import {
  startE2eBrowserCoverage,
  stopE2eBrowserCoverage,
} from "../helpers/e2eCoverage";
import { installHideNextDevOverlay } from "../helpers/hideNextDevOverlay";

type BrowserFixtures = {
  e2eCoverage: undefined;
};

export const test = base.extend<BrowserFixtures>({
  context: async ({ context }, use) => {
    await installHideNextDevOverlay(context);
    await use(context);
  },
  e2eCoverage: [
    async ({ page }, use, testInfo) => {
      await startE2eBrowserCoverage(page);
      await use(undefined);
      await stopE2eBrowserCoverage({ page, testInfo });
    },
    { auto: true },
  ],
});

export { expect };
