export const E2E_COVERAGE_ENV = "E2E_COVERAGE";
export const E2E_COVERAGE_INSPECT_PORT = 9229;
export const E2E_COVERAGE_START_CDP_PORT = 9229;
export const E2E_COVERAGE_DEV_CDP_PORT = 9230;
export const E2E_COVERAGE_BROWSER_DIR = "coverage/e2e-raw/browser";
export const E2E_COVERAGE_SERVER_DIR = "coverage/e2e-v8-server";

export const isE2eCoverageEnabled = (): boolean =>
  process.env[E2E_COVERAGE_ENV] === "1";
