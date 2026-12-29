if (process.env.NO_COLOR !== undefined) {
  delete process.env.NO_COLOR;
}

import { mkdirSync } from "node:fs";
import { cpus } from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import {
  E2E_COVERAGE_BROWSER_DIR,
  E2E_COVERAGE_INSPECT_PORT,
  E2E_COVERAGE_SERVER_DIR,
  isE2eCoverageEnabled,
} from "./e2e/e2eCoverage.constants";
import "./e2e/globalSetup.coverage";
import "./e2e/globalTeardown.coverage";
import {
  E2E_TAG_DESKTOP_ONLY_GREP,
  E2E_TAG_MOBILE_ONLY_GREP,
  E2E_TAG_SMOKE_GREP_INVERT,
} from "./e2e/e2eProjectTags.constants";
import {
  E2E_DEFAULT_TEST_TIMEOUT_MS,
  E2E_EXPECT_TIMEOUT_MS,
  E2E_TARGET_TEST_DURATION_MS,
} from "./e2e/e2eTimeouts.constants";
import {
  buildE2eWebServerNodeOptions,
  isCloudAgentE2eRuntime,
  resolveE2eWorkerCount,
} from "./e2e/e2eWorkerCount";
import { E2E_SMOKE_SPEC_FILES } from "./e2e/smokeSpecs.constants";
import { RESPONSIVE_VIEWPORT_PRESETS } from "./src/constants/layoutMediaQueries";
import { DISCOGS_OAUTH_TEST_ENV } from "./src/tests/discogsOAuthTestEnv";
import { E2E_FEATURE_FLAG_ENV } from "./src/tests/e2eFeatureFlagEnv";
import { E2E_CLIENT_MOUNTED_BUILD_VERSION } from "./src/tests/msw/e2eBuildVersion.constants";

const port = 6767;
const baseURL = `http://localhost:${port}`;
const isCi = Boolean(process.env.CI);
const isSmokeSuite = process.env.E2E_SMOKE === "1";
const isE2eCoverage = isE2eCoverageEnabled();

if (isE2eCoverage) {
  for (const relativeDir of [
    E2E_COVERAGE_BROWSER_DIR,
    E2E_COVERAGE_SERVER_DIR,
    "coverage/e2e",
  ]) {
    mkdirSync(path.resolve(relativeDir), { recursive: true });
  }
}

const chromiumProject = {
  name: "chromium",
  use: { ...devices["Desktop Chrome"] },
  grepInvert: isSmokeSuite
    ? E2E_TAG_SMOKE_GREP_INVERT
    : E2E_TAG_MOBILE_ONLY_GREP,
};

const responsiveProjects = [
  chromiumProject,
  {
    name: "phone",
    use: {
      ...devices["Desktop Chrome"],
      viewport: RESPONSIVE_VIEWPORT_PRESETS.phonePortrait,
    },
    grepInvert: E2E_TAG_DESKTOP_ONLY_GREP,
  },
  {
    name: "tablet",
    use: {
      ...devices["Desktop Chrome"],
      viewport: RESPONSIVE_VIEWPORT_PRESETS.tabletPortrait,
    },
    grepInvert: E2E_TAG_DESKTOP_ONLY_GREP,
  },
] as const;

const e2eWebServerEnv = {
  ...process.env,
  ...E2E_FEATURE_FLAG_ENV,
  NEXT_PUBLIC_E2E_MOCK_YOUTUBE_EMBED: "1",
  NEXT_PUBLIC_E2E_DEPLOYMENT_UPDATE_POLLING: "1",
  NEXT_PUBLIC_APP_BUILD_VERSION: E2E_CLIENT_MOUNTED_BUILD_VERSION,
  __NEXT_DISABLE_DEV_OVERLAY_UX: "1",
  NODE_OPTIONS: buildE2eWebServerNodeOptions({
    isE2eCoverage,
    inspectPort: E2E_COVERAGE_INSPECT_PORT,
  }),
  ...(isE2eCoverage
    ? { NODE_V8_COVERAGE: path.resolve(E2E_COVERAGE_SERVER_DIR) }
    : {}),
  DISCOGS_CONSUMER_KEY:
    process.env.DISCOGS_CONSUMER_KEY ??
    DISCOGS_OAUTH_TEST_ENV.DISCOGS_CONSUMER_KEY,
  DISCOGS_CONSUMER_SECRET:
    process.env.DISCOGS_CONSUMER_SECRET ??
    DISCOGS_OAUTH_TEST_ENV.DISCOGS_CONSUMER_SECRET,
};

const workers = resolveE2eWorkerCount({
  isCi,
  isCloudAgent: isCloudAgentE2eRuntime(),
  isE2eCoverage,
  cpuCount: cpus().length,
  ciWorkerCount: Number(process.env.E2E_CI_WORKERS),
  ...(process.env.E2E_WORKERS === undefined
    ? {}
    : { cloudWorkerCount: Number(process.env.E2E_WORKERS) }),
});

export default defineConfig({
  testDir: "./e2e",
  timeout: E2E_DEFAULT_TEST_TIMEOUT_MS,
  expect: {
    timeout: E2E_EXPECT_TIMEOUT_MS,
  },
  ...(isSmokeSuite ? { testMatch: [...E2E_SMOKE_SPEC_FILES] } : {}),
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  workers,
  reporter: "list",
  reportSlowTests: {
    max: 15,
    threshold: E2E_TARGET_TEST_DURATION_MS,
  },
  ...(isE2eCoverage
    ? {
        globalSetup: "./e2e/globalSetup.coverage.ts",
        globalTeardown: "./e2e/globalTeardown.coverage.ts",
      }
    : {}),
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: isSmokeSuite ? [chromiumProject] : [...responsiveProjects],
  webServer: {
    command: isCi
      ? "pnpm exec next start -p 6767"
      : "pnpm exec next dev -p 6767",
    url: baseURL,
    reuseExistingServer: !(isCi || isE2eCoverage),
    timeout: 120_000,
    stdout: isE2eCoverage ? "pipe" : "ignore",
    stderr: isE2eCoverage ? "pipe" : "ignore",
    env: e2eWebServerEnv,
  },
});
