import { afterEach, describe, expect, it } from "@jest/globals";
import {
  createPlaybackSkipSentrySessionId,
  resetPlaybackSkipSentrySessionIdFallbackForTests,
} from "src/lib/sentry/playbackSkipSentrySessionId.client";

describe("createPlaybackSkipSentrySessionId", () => {
  const originalCrypto = globalThis.crypto;

  afterEach(() => {
    Object.defineProperty(globalThis, "crypto", {
      value: originalCrypto,
      configurable: true,
    });
    resetPlaybackSkipSentrySessionIdFallbackForTests();
  });

  it("when crypto.randomUUID is available, returns a short id", () => {
    expect(createPlaybackSkipSentrySessionId()).toHaveLength(8);
  });

  it("when randomUUID is unavailable, uses a monotonic fallback id", () => {
    Object.defineProperty(globalThis, "crypto", {
      value: {},
      configurable: true,
    });
    resetPlaybackSkipSentrySessionIdFallbackForTests();

    const first = createPlaybackSkipSentrySessionId();
    const second = createPlaybackSkipSentrySessionId();

    expect(first).toMatch(/^[a-z0-9]+-1$/);
    expect(second).toMatch(/^[a-z0-9]+-2$/);
  });
});
