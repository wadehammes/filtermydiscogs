import { describe, expect, it } from "@jest/globals";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { ReleasePlaybackState } from "src/types/releasePlaybackContext.types";
import { createQueueItem } from "src/utils/playbackQueue";
import {
  areUpcomingQueuesEqual,
  buildPlaylistUpcomingAfterTrackKey,
  findActivePlaylistTrackKey,
  isPlaylistTrackActiveInPlayback,
  planPlaylistPlaybackStart,
  resolvePlaylistPlaybackActiveTrackPosition,
  resolvePlaylistTracksToQueueItems,
  resolvePlaylistTrackToQueueItem,
  resolvePlaylistTrackYoutubeVideoIdForQueue,
  resolveUpcomingQueueAfterPlaylistEnrich,
  shouldSyncUpcomingQueueToPlaylistOrder,
} from "src/utils/playlistPlayback";

const playbackStateWithRelease = (
  release: ReturnType<typeof releaseFactory.withDisplayDefaults>,
  activeTrackPosition: string | null,
  overrides: Partial<ReleasePlaybackState> = {},
): Pick<
  ReleasePlaybackState,
  | "release"
  | "activeTrackPosition"
  | "pendingTrackPosition"
  | "isReleasePreview"
  | "isMiniPlayerVisible"
> => ({
  release,
  activeTrackPosition,
  pendingTrackPosition: null,
  isReleasePreview: false,
  isMiniPlayerVisible: true,
  ...overrides,
});

describe("resolvePlaylistPlaybackActiveTrackPosition", () => {
  it("returns null during release preview playback", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });

    expect(
      resolvePlaylistPlaybackActiveTrackPosition(
        playbackStateWithRelease(release, "A1", { isReleasePreview: true }),
      ),
    ).toBeNull();
  });

  it("falls back to pending track position before the active index resolves", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });

    expect(
      resolvePlaylistPlaybackActiveTrackPosition(
        playbackStateWithRelease(release, null, {
          pendingTrackPosition: "B1",
        }),
      ),
    ).toBe("B1");
  });
});

describe("findActivePlaylistTrackKey", () => {
  it("returns the matching playlist track key for the active session", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
      }),
    ];

    expect(
      findActivePlaylistTrackKey(
        tracks,
        playbackStateWithRelease(release, "A2"),
      ),
    ).toBe("9001:A2");
  });
});

describe("areUpcomingQueuesEqual", () => {
  it("compares queue items by track identity in order", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const left = [
      createQueueItem({
        release,
        trackPosition: "A1",
        trackTitle: "Opening",
      }),
    ];
    const right = [
      createQueueItem({
        release,
        trackPosition: "A1",
        trackTitle: "Opening",
      }),
    ];

    expect(areUpcomingQueuesEqual(left, right)).toBe(true);
    expect(
      areUpcomingQueuesEqual(left, [
        createQueueItem({
          release,
          trackPosition: "A2",
          trackTitle: "Second",
        }),
      ]),
    ).toBe(false);
  });
});

describe("resolvePlaylistTrackToQueueItem", () => {
  it("builds a queue item when the release is in the collection", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const trackRow = playlistTrackRowFactory.opening();

    const item = resolvePlaylistTrackToQueueItem(trackRow, [release]);

    expect(item).toEqual({
      instanceId: "9001",
      trackPosition: "A1",
      trackTitle: "Opening",
      artist: "Test Artist",
      releaseTitle: "Test Album",
      release,
      youtubeVideoId: "dQw4w9WgXcQ",
    });
  });

  it("returns null when the instance is not in the collection and has no YouTube override", () => {
    const trackRow = playlistTrackRowFactory.opening({ youtube_id: null });

    expect(resolvePlaylistTrackToQueueItem(trackRow, [])).toBeNull();
  });

  it("builds a queue item from a YouTube override when the release is missing", () => {
    const trackRow = playlistTrackRowFactory.opening({
      instance_id: "4040",
      track_key: "4040:A1",
      youtube_id: "dQw4w9WgXcQ",
    });

    const item = resolvePlaylistTrackToQueueItem(trackRow, []);

    expect(item?.instanceId).toBe("4040");
    expect(item?.trackTitle).toBe("Opening");
    expect(item?.release.instance_id).toBe("4040");
    expect(item?.release.basic_information.thumb).toBe("");
    expect(item?.release.basic_information.cover_image).toBe("");
    expect(item?.youtubeVideoId).toBe("dQw4w9WgXcQ");
    expect(item?.artist).toBe("Test Artist");
  });

  it("builds a queue item from UserTrack discogs_release_id when the collection is not hydrated yet", () => {
    const trackRow = playlistTrackRowFactory.opening({
      instance_id: "4040",
      track_key: "4040:A1",
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: 12345,
    });

    const item = resolvePlaylistTrackToQueueItem(trackRow, []);

    expect(item?.instanceId).toBe("4040");
    expect(item?.release.basic_information.id).toBe(12345);
    expect(item?.youtubeVideoId).toBeUndefined();
  });
});

describe("resolvePlaylistTrackYoutubeVideoIdForQueue", () => {
  it("returns the saved youtube_id when the row is user-set, even if the release is in the collection", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const trackRow = playlistTrackRowFactory.opening();

    expect(
      resolvePlaylistTrackYoutubeVideoIdForQueue(trackRow, [release]),
    ).toBe("dQw4w9WgXcQ");
  });

  it("returns undefined for an in-collection row with no youtube_id and no Discogs embed", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const trackRow = playlistTrackRowFactory.opening({
      youtube_id: null,
      youtube_id_user_set: false,
    });

    expect(
      resolvePlaylistTrackYoutubeVideoIdForQueue(trackRow, [release]),
    ).toBeUndefined();
  });

  it("omits stale auto-sync youtube_id on in-collection rows until Discogs embed is known", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const trackRow = playlistTrackRowFactory.opening({
      youtube_id: "staleId12345",
      youtube_id_user_set: false,
    });

    expect(
      resolvePlaylistTrackYoutubeVideoIdForQueue(trackRow, [release]),
    ).toBeUndefined();
    expect(
      resolvePlaylistTrackYoutubeVideoIdForQueue(
        trackRow,
        [release],
        { omitRowYoutubeWhenReleaseInMap: true },
        "e2eNorm0001",
      ),
    ).toBe("e2eNorm0001");
  });

  it("returns the saved youtube_id when the release is not in the collection", () => {
    const trackRow = playlistTrackRowFactory.opening({
      instance_id: "4040",
      track_key: "4040:A1",
      youtube_id: "dQw4w9WgXcQ",
    });

    expect(resolvePlaylistTrackYoutubeVideoIdForQueue(trackRow, [])).toBe(
      "dQw4w9WgXcQ",
    );
  });

  it("keeps the saved youtube_id for public share when the release map is hydrated", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const trackRow = playlistTrackRowFactory.opening({
      youtube_id: "dQw4w9WgXcQ",
    });

    expect(
      resolvePlaylistTrackYoutubeVideoIdForQueue(trackRow, [release], {
        omitRowYoutubeWhenReleaseInMap: false,
      }),
    ).toBe("dQw4w9WgXcQ");
  });
});

describe("resolvePlaylistTracksToQueueItems", () => {
  it("preserves playlist order and skips missing releases", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const playable = playlistTrackRowFactory.opening();
    const missing = playlistTrackRowFactory.opening({
      instance_id: "4040",
      track_key: "4040:B1",
      track_position: "B1",
      youtube_id: null,
    });

    const items = resolvePlaylistTracksToQueueItems(
      [playable, missing],
      [release],
    );

    expect(items).toHaveLength(1);
    expect(items[0]?.trackPosition).toBe("A1");
  });
});

describe("planPlaylistPlaybackStart", () => {
  it("returns start row, queue item, and upcoming rows from the start key", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
      }),
    ];

    const plan = planPlaylistPlaybackStart(tracks, "9001:A1", [release]);

    expect(plan?.startItem.trackPosition).toBe("A1");
    expect(plan?.upcomingItems).toHaveLength(1);
    expect(plan?.upcomingItems[0]?.trackPosition).toBe("A2");
  });

  it("plans upcoming in-collection auto-sync rows without stale youtube_id on queue items", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
        youtube_id: "staleId12345",
        youtube_id_user_set: false,
      }),
    ];

    const plan = planPlaylistPlaybackStart(tracks, "9001:A1", [release]);

    expect(plan?.upcomingItems[0]?.youtubeVideoId).toBeUndefined();
  });

  it("returns null when no playable row exists from the start key", () => {
    const tracks = [playlistTrackRowFactory.opening({ youtube_id: null })];

    expect(planPlaylistPlaybackStart(tracks, "9001:A1", [])).toBeNull();
  });

  it("returns null when the start track key is not in the playlist", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [playlistTrackRowFactory.opening()];

    expect(
      planPlaylistPlaybackStart(tracks, "missing-key", [release]),
    ).toBeNull();
  });
});

describe("buildPlaylistUpcomingAfterTrackKey", () => {
  it("returns playable rows after the start key in playlist order", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [
      playlistTrackRowFactory.opening(),
      playlistTrackRowFactory.opening({
        track_key: "9001:A2",
        track_position: "A2",
        sort_order: 2,
      }),
    ];

    const upcoming = buildPlaylistUpcomingAfterTrackKey(tracks, "9001:A1", [
      release,
    ]);

    expect(upcoming).toHaveLength(1);
    expect(upcoming[0]?.trackPosition).toBe("A2");
  });

  it("returns an empty list when the start track key is missing", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const tracks = [playlistTrackRowFactory.opening()];

    expect(
      buildPlaylistUpcomingAfterTrackKey(tracks, "missing-key", [release]),
    ).toEqual([]);
  });
});

describe("shouldSyncUpcomingQueueToPlaylistOrder", () => {
  it("returns true when upcoming rows follow playlist order after the active track", () => {
    const orderedKeys = ["9001:A1", "9001:A2", "9001:A3"];
    const upcoming = [
      createQueueItem({
        release: releaseFactory.withDisplayDefaults({ instance_id: "9001" }),
        trackPosition: "A2",
        trackTitle: "Second",
      }),
    ];

    expect(
      shouldSyncUpcomingQueueToPlaylistOrder(orderedKeys, "9001:A1", upcoming),
    ).toBe(true);
  });

  it("returns false when there is no active track key", () => {
    expect(shouldSyncUpcomingQueueToPlaylistOrder(["9001:A1"], null, [])).toBe(
      false,
    );
  });

  it("returns false when an upcoming row is not present in the playlist order", () => {
    const orderedKeys = ["9001:A1", "9001:A2"];
    const upcoming = [
      createQueueItem({
        release: releaseFactory.withDisplayDefaults({ instance_id: "4040" }),
        trackPosition: "A1",
        trackTitle: "Missing",
      }),
    ];

    expect(
      shouldSyncUpcomingQueueToPlaylistOrder(orderedKeys, "9001:A1", upcoming),
    ).toBe(false);
  });

  it("returns false when upcoming rows break playlist order", () => {
    const orderedKeys = ["9001:A1", "9001:A2", "9001:A3"];
    const upcoming = [
      createQueueItem({
        release: releaseFactory.withDisplayDefaults({ instance_id: "9001" }),
        trackPosition: "A1",
        trackTitle: "Opening",
      }),
    ];

    expect(
      shouldSyncUpcomingQueueToPlaylistOrder(orderedKeys, "9001:A2", upcoming),
    ).toBe(false);
  });
});

describe("isPlaylistTrackActiveInPlayback", () => {
  it("returns true when instance and track position match the active session", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const trackRow = playlistTrackRowFactory.opening();
    const playback = playbackStateWithRelease(release, "A1");

    expect(isPlaylistTrackActiveInPlayback(trackRow, playback)).toBe(true);
  });

  it("returns false when the position differs", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const trackRow = playlistTrackRowFactory.opening();
    const playback = playbackStateWithRelease(release, "B1");

    expect(isPlaylistTrackActiveInPlayback(trackRow, playback)).toBe(false);
  });

  it("returns false during release preview playback", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const trackRow = playlistTrackRowFactory.opening();
    const playback = playbackStateWithRelease(release, "A1", {
      isReleasePreview: true,
    });

    expect(isPlaylistTrackActiveInPlayback(trackRow, playback)).toBe(false);
  });

  it("matches pending track position before release detail resolves the active index", () => {
    const release = releaseFactory.withDisplayDefaults({ instance_id: "9001" });
    const trackRow = playlistTrackRowFactory.opening();
    const playback = playbackStateWithRelease(release, null, {
      pendingTrackPosition: "A1",
    });

    expect(isPlaylistTrackActiveInPlayback(trackRow, playback)).toBe(true);
  });
});

describe("resolveUpcomingQueueAfterPlaylistEnrich", () => {
  const releaseOne = releaseFactory.withDisplayDefaults({
    instance_id: "9001",
  });
  const releaseTwo = releaseFactory.withDisplayDefaults({
    instance_id: "9002",
  });
  const releaseThree = releaseFactory.withDisplayDefaults({
    instance_id: "9003",
  });

  const plannedSecond = createQueueItem({
    release: releaseTwo,
    trackPosition: "A1",
    trackTitle: "Second",
  });
  const plannedThird = createQueueItem({
    release: releaseThree,
    trackPosition: "A1",
    trackTitle: "Third",
  });
  const enrichedSecond = createQueueItem({
    release: releaseTwo,
    trackPosition: "A1",
    trackTitle: "Second",
    youtubeVideoId: "enrichedTwo1",
  });
  const enrichedThird = createQueueItem({
    release: releaseThree,
    trackPosition: "A1",
    trackTitle: "Third",
    youtubeVideoId: "enrichedThr1",
  });
  const queueBeforeStart = [
    createQueueItem({
      release: releaseOne,
      trackPosition: "A1",
      trackTitle: "Previous session",
    }),
  ];

  it("copies enriched youtube ids onto upcoming rows that still match the planned start queue", () => {
    expect(
      resolveUpcomingQueueAfterPlaylistEnrich({
        currentQueue: [plannedSecond, plannedThird],
        plannedUpcoming: [plannedSecond, plannedThird],
        queueBeforeStart,
        enrichedUpcoming: [enrichedSecond, enrichedThird],
      }),
    ).toEqual([enrichedSecond, enrichedThird]);
  });

  it("keeps the remaining upcoming row after Next and does not restore the consumed track", () => {
    expect(
      resolveUpcomingQueueAfterPlaylistEnrich({
        currentQueue: [plannedThird],
        plannedUpcoming: [plannedSecond, plannedThird],
        queueBeforeStart,
        enrichedUpcoming: [enrichedSecond, enrichedThird],
      }),
    ).toEqual([enrichedThird]);
  });

  it("applies the full enriched upcoming list when the live queue is still the pre-start snapshot", () => {
    expect(
      resolveUpcomingQueueAfterPlaylistEnrich({
        currentQueue: queueBeforeStart,
        plannedUpcoming: [plannedSecond, plannedThird],
        queueBeforeStart,
        enrichedUpcoming: [enrichedSecond, enrichedThird],
      }),
    ).toEqual([enrichedSecond, enrichedThird]);
  });

  it("returns null when current upcoming already has the enriched youtube ids", () => {
    expect(
      resolveUpcomingQueueAfterPlaylistEnrich({
        currentQueue: [enrichedSecond, enrichedThird],
        plannedUpcoming: [plannedSecond, plannedThird],
        queueBeforeStart,
        enrichedUpcoming: [enrichedSecond, enrichedThird],
      }),
    ).toBeNull();
  });
});
