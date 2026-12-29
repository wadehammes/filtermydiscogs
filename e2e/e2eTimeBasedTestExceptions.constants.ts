export type E2eTimeBasedTestException = {
  readonly specFile: string;
  readonly reason: string;
  readonly configuredTimeoutMs: number;
};

export const E2E_TIME_BASED_TEST_EXCEPTIONS: readonly E2eTimeBasedTestException[] =
  [
    {
      specFile: "authenticated-embed-watchdog.spec.ts",
      reason:
        "Embed watchdog arms, re-arms, and skip bonuses mirror production ms constants.",
      configuredTimeoutMs: 90_000,
    },
    {
      specFile: "authenticated-cross-surface-playback.spec.ts",
      reason:
        "Single long flow across public share URLs, collection, and client nav.",
      configuredTimeoutMs: 180_000,
    },
    {
      specFile: "authenticated-discogs-release-batch-resilience.spec.ts",
      reason: "Waits for batched release enrich under MSW delay.",
      configuredTimeoutMs: 120_000,
    },
    {
      specFile: "authenticated-manual-queue-playback.spec.ts",
      reason: "Manual queue reorder and multi-step playback curation.",
      configuredTimeoutMs: 90_000,
    },
    {
      specFile: "authenticated-playback-queue-advance.spec.ts",
      reason: "Queue advance with delayed album enrich and multi-track queue.",
      configuredTimeoutMs: 120_000,
    },
    {
      specFile: "authenticated-playlist-multi-track.spec.ts",
      reason: "Multi-playlist rows with delayed Discogs enrich and Next hops.",
      configuredTimeoutMs: 90_000,
    },
    {
      specFile: "authenticated-similar-queue-playback.spec.ts",
      reason: "Similar-queue tail build and watchdog grace under load.",
      configuredTimeoutMs: 120_000,
    },
    {
      specFile: "authenticated-playback-dock-controls.spec.ts",
      reason: "Reload + mock embed elapsed progression.",
      configuredTimeoutMs: 30_000,
    },
    {
      specFile: "authenticated-playback-transport-sync.spec.ts",
      reason: "Transport sync pause grace and mock iframe retries.",
      configuredTimeoutMs: 30_000,
    },
    {
      specFile: "authenticated-playlist-playback.spec.ts",
      reason:
        "Delayed row enrich race (2.5s MSW delay) and elapsed assertions.",
      configuredTimeoutMs: 30_000,
    },
    {
      specFile: "a11y-axe-audit.spec.ts",
      reason: "Multi-route axe analyze audits per viewport project.",
      configuredTimeoutMs: 120_000,
    },
  ] as const;
