import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type {
  DiscogsTrack,
  DiscogsVideo,
} from "src/types/discogs-release-detail.types";
import {
  appendQueueItem,
  buildCurrentQueueItem,
  buildFullPlayableAlbumQueue,
  buildPlayableAlbumQueue,
  createPreviewQueueItem,
  createQueueItem,
  filterQueueWithoutReleaseAlbumTracks,
  findQueueItemIndex,
  getQueuedTrackPositionsForInstance,
  getQueueItemKey,
  getQueueItemListId,
  isSameQueueItem,
  prependQueueItem,
  removeQueueItemAtIndex,
  reorderQueueItems,
  resolveListenRecordingPreviewVideo,
  resolveListenRecordingQueueItem,
  resolveSimilarTailExtensionContext,
  shuffleQueueItems,
  upcomingFromAlbumQueue,
} from "./playbackQueue";

describe("playbackQueue", () => {
  const release = releaseFactory.build({ instance_id: "101" });
  const otherRelease = releaseFactory.build({ instance_id: "202" });

  const tracks: DiscogsTrack[] = [
    discogsTrackFactory.build({
      position: "A1",
      title: "First",
      type_: "track",
    }),
    discogsTrackFactory.build({
      position: "A2",
      title: "Second",
      type_: "track",
    }),
    discogsTrackFactory.build({
      position: "B1",
      title: "Third",
      type_: "track",
    }),
  ];

  const videos: DiscogsVideo[] = [
    discogsVideoFactory.youtube({
      uri: "https://www.youtube.com/watch?v=abc12345678",
      title: "First",
    }),
    discogsVideoFactory.youtube({
      uri: "https://www.youtube.com/watch?v=def98765432",
      title: "Second",
    }),
  ];

  it("filters upcoming album tracks for one release without touching preview rows", () => {
    const previewItem = createPreviewQueueItem({
      release,
      video: discogsVideoFactory.youtube({
        uri: "https://www.youtube.com/watch?v=abc12345678",
        title: "Upload",
      }),
    });
    const albumItem = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    const otherAlbumItem = createQueueItem({
      release: otherRelease,
      trackPosition: "A1",
      trackTitle: "Other",
    });
    const queue = [albumItem, previewItem, otherAlbumItem];
    const positionSet = new Set(["A1", "A2"]);

    expect(
      filterQueueWithoutReleaseAlbumTracks(
        queue,
        String(release.instance_id),
        positionSet,
      ),
    ).toEqual([previewItem, otherAlbumItem]);
  });

  it("creates queue items with optional playlist metadata when provided", () => {
    const item = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
      youtubeVideoId: "  dQw4w9WgXcQ  ",
      artist: " Artist ",
      releaseTitle: " Album ",
    });

    expect(item.youtubeVideoId).toBe("dQw4w9WgXcQ");
    expect(item.artist).toBe("Artist");
    expect(item.releaseTitle).toBe("Album");
  });

  it("omits blank optional playlist metadata on queue items", () => {
    const item = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
      youtubeVideoId: "   ",
      artist: null,
      releaseTitle: "",
    });

    expect(item.youtubeVideoId).toBeUndefined();
    expect(item.artist).toBeUndefined();
    expect(item.releaseTitle).toBeUndefined();
  });

  it("creates stable queue item keys", () => {
    const item = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });

    expect(getQueueItemKey(item)).toBe("101:A1");
    expect(getQueueItemListId(item, 0)).toBe("101:A1#0");
    expect(getQueueItemListId(item, 1)).toBe("101:A1#1");
    expect(
      isSameQueueItem(item, {
        instanceId: "101",
        trackPosition: "A1",
      }),
    ).toBe(true);
  });

  it("creates preview queue items with synthetic positions", () => {
    const item = createPreviewQueueItem({
      release,
      video: discogsVideoFactory.youtube({
        uri: "https://www.youtube.com/watch?v=abc12345678",
        title: "Full Album Upload",
      }),
    });

    expect(item.previewVideoUri).toBe(
      "https://www.youtube.com/watch?v=abc12345678",
    );
    expect(item.trackPosition.startsWith("preview:")).toBe(true);
    expect(item.trackTitle).toBe("Full Album Upload");
  });

  it("builds playable album queue from a start position", () => {
    const queue = buildPlayableAlbumQueue({
      release,
      tracks,
      videos,
      startPosition: "A2",
    });

    expect(queue.map((item) => item.trackPosition)).toEqual(["A2"]);
  });

  it("builds a full playable album queue from the first matched track", () => {
    const queue = buildFullPlayableAlbumQueue({
      release,
      tracks,
      videos,
    });

    expect(queue.map((item) => item.trackPosition)).toEqual(["A1", "A2"]);
  });

  it("returns an empty queue when the start track has no matched video", () => {
    const queue = buildPlayableAlbumQueue({
      release,
      tracks,
      videos,
      startPosition: "B1",
    });

    expect(queue).toEqual([]);
  });

  it("derives upcoming tracks from an album queue without the current row", () => {
    const albumQueue = buildPlayableAlbumQueue({
      release,
      tracks,
      videos,
      startPosition: "A1",
    });

    expect(
      upcomingFromAlbumQueue(albumQueue).map((item) => item.trackPosition),
    ).toEqual(["A2"]);
  });

  it("appends unique queue items", () => {
    const first = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    const duplicate = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    const second = createQueueItem({
      release: otherRelease,
      trackPosition: "B1",
      trackTitle: "Other",
    });

    expect(appendQueueItem([first], duplicate)).toEqual([first]);
    expect(appendQueueItem([first], second)).toEqual([first, second]);
  });

  it("prepends queue items for history rewind", () => {
    const first = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    const second = createQueueItem({
      release,
      trackPosition: "A2",
      trackTitle: "Second",
    });

    expect(prependQueueItem([second], first)).toEqual([first, second]);
  });

  it("builds the current queue item from release playback state", () => {
    const track = tracks[0];

    if (!track) {
      throw new Error("Expected fixture track");
    }

    expect(
      buildCurrentQueueItem({
        release,
        previewVideo: null,
        activeTrack: track,
      })?.trackPosition,
    ).toBe("A1");

    expect(
      buildCurrentQueueItem({
        release,
        previewVideo: videos[0] ?? null,
        activeTrack: null,
      })?.previewVideoUri,
    ).toBe("https://www.youtube.com/watch?v=abc12345678");
  });

  it("resolves listen recording to preview track, not A1, during release preview", () => {
    const track = tracks[0];
    const video = videos[0];

    if (!(track && video)) {
      throw new Error("Expected fixture track and video");
    }

    expect(
      resolveListenRecordingQueueItem({
        isReleasePreview: true,
        activeTrackPosition: null,
        release,
        previewVideo: video,
        activeTrack: track,
      })?.trackPosition,
    ).toBe("preview:https://www.youtube.com/watch?v=abc12345678");

    expect(
      resolveListenRecordingQueueItem({
        isReleasePreview: true,
        activeTrackPosition: null,
        release,
        previewVideo: null,
        activeTrack: track,
      }),
    ).toBeNull();
  });

  it("when release preview is playing, resolves the listen video from activeVideoId", () => {
    const matched = videos[1];

    if (!matched) {
      throw new Error("Expected fixture video");
    }

    expect(
      resolveListenRecordingPreviewVideo({
        isReleasePreview: true,
        activeVideoId: "def98765432",
        activeTrackPosition: null,
        videos,
      })?.uri,
    ).toBe(matched.uri);
  });

  it("when release preview has no activeVideoId, does not fall back to a preview position", () => {
    expect(
      resolveListenRecordingPreviewVideo({
        isReleasePreview: true,
        activeVideoId: null,
        activeTrackPosition:
          "preview:https://www.youtube.com/watch?v=abc12345678",
        videos,
      }),
    ).toBeNull();
  });

  it("when release preview activeVideoId does not match a video, returns null", () => {
    expect(
      resolveListenRecordingPreviewVideo({
        isReleasePreview: true,
        activeVideoId: "missingvideo",
        activeTrackPosition: null,
        videos,
      }),
    ).toBeNull();
  });

  it("when playback is not a release preview, resolves a preview-position video by uri", () => {
    const matched = videos[0];

    if (!matched) {
      throw new Error("Expected fixture video");
    }

    expect(
      resolveListenRecordingPreviewVideo({
        isReleasePreview: false,
        activeVideoId: "def98765432",
        activeTrackPosition: `preview:${matched.uri}`,
        videos,
      })?.uri,
    ).toBe(matched.uri);
  });

  it("when playback is not a release preview, ignores album track positions", () => {
    expect(
      resolveListenRecordingPreviewVideo({
        isReleasePreview: false,
        activeVideoId: "abc12345678",
        activeTrackPosition: "A1",
        videos,
      }),
    ).toBeNull();
  });

  it("resolves listen recording to album track when not in release preview", () => {
    const track = tracks[0];
    const video = videos[0];

    if (!(track && video)) {
      throw new Error("Expected fixture track and video");
    }

    expect(
      resolveListenRecordingQueueItem({
        isReleasePreview: false,
        activeTrackPosition: "A1",
        release,
        previewVideo: video,
        activeTrack: track,
      })?.trackPosition,
    ).toBe("A1");

    expect(
      resolveListenRecordingQueueItem({
        isReleasePreview: false,
        activeTrackPosition:
          "preview:https://www.youtube.com/watch?v=abc12345678",
        release,
        previewVideo: video,
        activeTrack: null,
      })?.trackPosition,
    ).toBe("preview:https://www.youtube.com/watch?v=abc12345678");
  });

  it("shuffles queue items", () => {
    const first = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    const second = createQueueItem({
      release,
      trackPosition: "A2",
      trackTitle: "Second",
    });
    const third = createQueueItem({
      release: otherRelease,
      trackPosition: "B1",
      trackTitle: "Third",
    });

    const randomSpy = jest.spyOn(Math, "random").mockReturnValue(0);

    expect(
      shuffleQueueItems([first, second, third]).map((item) => item.trackTitle),
    ).toEqual(["Second", "Third", "First"]);

    randomSpy.mockRestore();
  });

  it("finds and removes queue items by index", () => {
    const first = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    const second = createQueueItem({
      release,
      trackPosition: "A2",
      trackTitle: "Second",
    });
    const queue = [first, second];

    expect(findQueueItemIndex(queue, second)).toBe(1);
    expect(removeQueueItemAtIndex(queue, 0)).toEqual([second]);
  });

  it("collects queued track positions for one release instance", () => {
    const first = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    const second = createQueueItem({
      release,
      trackPosition: "A2",
      trackTitle: "Second",
    });
    const other = createQueueItem({
      release: otherRelease,
      trackPosition: "B1",
      trackTitle: "Other",
    });

    expect(
      getQueuedTrackPositionsForInstance(
        [first, second, other],
        String(release.instance_id),
      ),
    ).toEqual(new Set(["A1", "A2"]));
  });

  it("reorders upcoming queue items", () => {
    const first = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    const second = createQueueItem({
      release,
      trackPosition: "A2",
      trackTitle: "Second",
    });
    const third = createQueueItem({
      release: otherRelease,
      trackPosition: "B1",
      trackTitle: "Third",
    });
    const queue = [first, second, third];

    expect(
      reorderQueueItems(queue, 0, 2).map((item) => item.trackTitle),
    ).toEqual(["Second", "Third", "First"]);
  });

  it("uses the playing track as the similar tail source when upcoming is empty", () => {
    const playingItem = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "Only track",
    });

    expect(
      resolveSimilarTailExtensionContext({
        upcomingQueue: [],
        playingRelease: release,
        playingQueueItem: playingItem,
      }),
    ).toEqual({
      sourceRelease: release,
      existingQueue: [playingItem],
    });
  });

  it("uses the last upcoming row as the similar tail source when the queue is not empty", () => {
    const first = createQueueItem({
      release,
      trackPosition: "A1",
      trackTitle: "First",
    });
    const last = createQueueItem({
      release: otherRelease,
      trackPosition: "B1",
      trackTitle: "Last queued",
    });

    expect(
      resolveSimilarTailExtensionContext({
        upcomingQueue: [first, last],
        playingRelease: release,
        playingQueueItem: null,
      }),
    ).toEqual({
      sourceRelease: otherRelease,
      existingQueue: [first, last],
    });
  });
});
