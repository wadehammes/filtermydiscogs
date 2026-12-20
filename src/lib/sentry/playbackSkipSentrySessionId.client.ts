let playbackSkipSentrySessionIdFallbackCounter = 0;

export const resetPlaybackSkipSentrySessionIdFallbackForTests = () => {
  playbackSkipSentrySessionIdFallbackCounter = 0;
};

export const createPlaybackSkipSentrySessionId = (): string => {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID().slice(0, 8);
  }

  playbackSkipSentrySessionIdFallbackCounter += 1;
  return `${Date.now().toString(36)}-${playbackSkipSentrySessionIdFallbackCounter.toString(36)}`;
};
