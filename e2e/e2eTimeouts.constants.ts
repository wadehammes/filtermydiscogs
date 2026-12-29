const isCiE2e = Boolean(process.env.CI);

export const E2E_TARGET_TEST_DURATION_MS = 6_000;

export const E2E_DEFAULT_TEST_TIMEOUT_MS = isCiE2e ? 30_000 : 120_000;

export const E2E_EXPECT_TIMEOUT_MS = isCiE2e ? 5_000 : 15_000;

export const E2E_ROUTE_READY_TIMEOUT_MS = isCiE2e ? 10_000 : 30_000;

export const E2E_NAVIGATION_TIMEOUT_MS = isCiE2e ? 15_000 : 60_000;

export const E2E_PLAYBACK_ELAPSED_POLL_TIMEOUT_MS = 8_000;

export const E2E_A11Y_ROUTE_AUDIT_TEST_TIMEOUT_MS = 120_000;
