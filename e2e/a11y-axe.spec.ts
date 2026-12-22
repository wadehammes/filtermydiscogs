import { E2E_TAG_FULL_SUITE } from "./e2eProjectTags.constants";
import { test } from "./fixtures/browser.fixture";
import { expectNoAxeViolations } from "./helpers/axeAudit";

const axeHarnessMinimalHtml = `<!DOCTYPE html>
<html lang="en">
  <head><title>axe harness</title></head>
  <body>
    <main><h1>axe harness</h1><p><a href="https://example.com">Example</a></p></main>
  </body>
</html>`;

test.describe("axe accessibility", () => {
  test("playwright axe harness reports no violations on minimal document", {
    tag: E2E_TAG_FULL_SUITE,
  }, async ({ page }) => {
    await page.setContent(axeHarnessMinimalHtml, {
      waitUntil: "domcontentloaded",
    });
    await expectNoAxeViolations(page);
  });
});
