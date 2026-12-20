import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { PLAYBACK_EMBED_UNAVAILABLE_FALLBACK as fallbackFromConstants } from "src/constants/playbackEmbedErrorCodes";
import { playbackSkipLogEntryFactory } from "src/tests/factories/PlaybackSkipLogEntry.factory";
import {
  createPlaybackEmbedUnavailableSkipHandler,
  PLAYBACK_EMBED_UNAVAILABLE_FALLBACK,
  resolvePlaybackEmbedUnavailableReason,
} from "src/utils/playbackEmbedUnavailableSkip";

describe("playbackEmbedUnavailableSkip constants", () => {
  it("re-exports PLAYBACK_EMBED_UNAVAILABLE_FALLBACK from playbackEmbedErrorCodes", () => {
    expect(PLAYBACK_EMBED_UNAVAILABLE_FALLBACK).toBe(-1);
    expect(PLAYBACK_EMBED_UNAVAILABLE_FALLBACK).toBe(fallbackFromConstants);
  });

  it("resolvePlaybackEmbedUnavailableReason treats fallback code as private or removed", () => {
    expect(
      resolvePlaybackEmbedUnavailableReason(
        PLAYBACK_EMBED_UNAVAILABLE_FALLBACK,
      ),
    ).toBe("Private, removed, blocked, or still loading");
  });
});

describe("createPlaybackEmbedUnavailableSkipHandler", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("appends skip toast once per track while failures are in flight", () => {
    const appendSkip = jest.fn();
    const playNext = jest.fn();
    const resolveSkipDisplay = jest.fn(() => ({
      trackLabel: "A1 Track - Artist, Album",
    }));

    const handler = createPlaybackEmbedUnavailableSkipHandler({
      appendSkip,
      resolveSkipDisplay,
      isSkipAllowed: () => true,
    });

    handler.handleFailure(100, playNext);
    handler.handleFailure(PLAYBACK_EMBED_UNAVAILABLE_FALLBACK, playNext);

    expect(appendSkip).toHaveBeenCalledTimes(1);
    expect(appendSkip.mock.calls[0]?.[0]).toEqual(
      playbackSkipLogEntryFactory.privateOrRemovedOnYoutube({
        trackLabel: "A1 Track - Artist, Album",
        context: undefined,
        userReportSent: undefined,
      }),
    );

    const onSkip = appendSkip.mock.calls[0]?.[1] as (() => void) | undefined;
    onSkip?.();
    expect(playNext).toHaveBeenCalledTimes(1);
  });

  it("does not append skip when there is no active playback session", () => {
    const appendSkip = jest.fn();
    const playNext = jest.fn();

    const handler = createPlaybackEmbedUnavailableSkipHandler({
      appendSkip,
      resolveSkipDisplay: () => ({ trackLabel: "A1 Track - Artist, Album" }),
      isSkipAllowed: () => false,
    });

    handler.handleFailure(100, playNext);

    expect(appendSkip).not.toHaveBeenCalled();
    expect(playNext).not.toHaveBeenCalled();
  });

  it("appends skip when transport is paused but the playback session is still active", () => {
    const appendSkip = jest.fn();
    const playNext = jest.fn();

    const handler = createPlaybackEmbedUnavailableSkipHandler({
      appendSkip,
      resolveSkipDisplay: () => ({ trackLabel: "A1 Track" }),
      isSkipAllowed: () => true,
    });

    handler.handleFailure(100, playNext);

    expect(appendSkip).toHaveBeenCalledTimes(1);
  });

  it("resolves skip context before onBeforeSkip clears embed session refs", () => {
    const appendSkip = jest.fn();
    const reportSkip =
      jest.fn<
        (
          payload: Parameters<
            typeof import("src/lib/sentry/reportPlaybackSkip").reportPlaybackSkipToSentry
          >[0],
        ) => void
      >();
    const playNext = jest.fn();
    const resolveSkipContext = jest.fn(() => ({
      videoUiLoading: true,
      embedConfirmed: false,
    }));
    const onBeforeSkip = jest.fn(() => {
      resolveSkipContext.mockReturnValue({
        videoUiLoading: false,
        embedConfirmed: true,
      });
    });

    const handler = createPlaybackEmbedUnavailableSkipHandler({
      appendSkip,
      reportSkip,
      resolveSkipDisplay: () => ({ trackLabel: "A1 Track" }),
      resolveSkipContext,
      onBeforeSkip,
      isSkipAllowed: () => true,
    });

    handler.handleFailure(PLAYBACK_EMBED_UNAVAILABLE_FALLBACK, playNext);

    expect(onBeforeSkip).toHaveBeenCalledTimes(1);
    expect(reportSkip).toHaveBeenCalledWith(
      expect.objectContaining({
        context: { videoUiLoading: true, embedConfirmed: false },
      }),
    );
  });

  it("reports skip to monitoring before showing the toast", () => {
    const appendSkip = jest.fn();
    const reportSkip =
      jest.fn<
        (
          payload: Parameters<
            typeof import("src/lib/sentry/reportPlaybackSkip").reportPlaybackSkipToSentry
          >[0],
        ) => void
      >();
    const playNext = jest.fn();

    const handler = createPlaybackEmbedUnavailableSkipHandler({
      appendSkip,
      reportSkip,
      resolveSkipDisplay: () => ({ trackLabel: "A1 Track" }),
      resolveSkipContext: () => ({
        youtubeVideoId: "yt123",
        watchdogMs: 5000,
        connectionQuality: "fast",
      }),
      isSkipAllowed: () => true,
    });

    handler.handleFailure(101, playNext);

    const expectedSkip = playbackSkipLogEntryFactory.embedDisabledReport({
      trackLabel: "A1 Track",
      context: {
        youtubeVideoId: "yt123",
        watchdogMs: 5000,
        connectionQuality: "fast",
      },
    });

    expect(reportSkip).toHaveBeenCalledWith(expectedSkip);
    expect(appendSkip).toHaveBeenCalledTimes(1);
    expect(appendSkip.mock.calls[0]?.[0]).toEqual(expectedSkip);
  });

  it("uses fallback copy when onError never arrives", () => {
    const appendSkip = jest.fn();
    const playNext = jest.fn();

    const handler = createPlaybackEmbedUnavailableSkipHandler({
      appendSkip,
      resolveSkipDisplay: () => ({
        trackLabel: "A1 Track - Artist, Album",
      }),
      isSkipAllowed: () => true,
    });

    handler.handleFailure(PLAYBACK_EMBED_UNAVAILABLE_FALLBACK, playNext);

    expect(appendSkip).toHaveBeenCalledTimes(1);
    expect(appendSkip.mock.calls[0]?.[0]).toEqual(
      playbackSkipLogEntryFactory.embedUnavailableFallback({
        trackLabel: "A1 Track - Artist, Album",
        context: undefined,
        userReportSent: undefined,
      }),
    );
  });

  it("logs unavailable skip append when localStorage fmd_debug_playback_embed is 1", () => {
    localStorage.setItem("fmd_debug_playback_embed", "1");
    const infoSpy = jest.spyOn(console, "info").mockImplementation(() => {});
    const appendSkip = jest.fn();
    const playNext = jest.fn();
    const resolveSkipDisplay = jest.fn(() => ({
      trackLabel: "A1 Track",
    }));

    const handler = createPlaybackEmbedUnavailableSkipHandler({
      appendSkip,
      resolveSkipDisplay,
      isSkipAllowed: () => true,
    });

    handler.handleFailure(100, playNext);

    expect(infoSpy).toHaveBeenCalledWith(
      "[fmd playback embed] unavailable skip append",
      expect.objectContaining({
        errorCode: 100,
        reason: "Private or removed on YouTube",
        trackLabel: "A1 Track",
      }),
    );
    infoSpy.mockRestore();
  });

  it("logs unavailable skip blocked when localStorage fmd_debug_playback_embed is 1", () => {
    localStorage.setItem("fmd_debug_playback_embed", "1");
    const infoSpy = jest.spyOn(console, "info").mockImplementation(() => {});
    const appendSkip = jest.fn();
    const playNext = jest.fn();

    const handler = createPlaybackEmbedUnavailableSkipHandler({
      appendSkip,
      resolveSkipDisplay: () => ({ trackLabel: "A1 Track" }),
      isSkipAllowed: () => false,
    });

    handler.handleFailure(100, playNext);

    expect(infoSpy).toHaveBeenCalledWith(
      "[fmd playback embed] unavailable skip blocked",
      expect.objectContaining({
        errorCode: 100,
        isSkipAllowed: false,
      }),
    );
    expect(appendSkip).not.toHaveBeenCalled();
    expect(playNext).not.toHaveBeenCalled();
    infoSpy.mockRestore();
  });
});
