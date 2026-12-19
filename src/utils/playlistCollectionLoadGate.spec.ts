import { describe, expect, it } from "@jest/globals";
import { shouldHoldPlaylistPlaybackForCollectionLoad } from "src/utils/playlistCollectionLoadGate";

describe("shouldHoldPlaylistPlaybackForCollectionLoad", () => {
  it("when collection playback still has unresolved rows while loading, holds playback", () => {
    expect(
      shouldHoldPlaylistPlaybackForCollectionLoad({
        usesPublicReleases: false,
        collectionLoading: true,
        unresolvedTrackCount: 8,
      }),
    ).toBe(true);
  });

  it("when every row can already play, does not hold playback during collection load", () => {
    expect(
      shouldHoldPlaylistPlaybackForCollectionLoad({
        usesPublicReleases: false,
        collectionLoading: true,
        unresolvedTrackCount: 0,
      }),
    ).toBe(false);
  });

  it("when collection load has finished, does not hold playback for unresolved rows", () => {
    expect(
      shouldHoldPlaylistPlaybackForCollectionLoad({
        usesPublicReleases: false,
        collectionLoading: false,
        unresolvedTrackCount: 8,
      }),
    ).toBe(false);
  });

  it("when public playlist releases are provided, does not hold playback for collection load", () => {
    expect(
      shouldHoldPlaylistPlaybackForCollectionLoad({
        usesPublicReleases: true,
        collectionLoading: true,
        unresolvedTrackCount: 8,
      }),
    ).toBe(false);
  });
});
