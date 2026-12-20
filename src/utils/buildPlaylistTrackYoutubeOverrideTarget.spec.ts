import { describe, expect, it, jest } from "@jest/globals";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { discogsReleaseQueryOptions } from "src/hooks/queries/useDiscogsReleaseQuery";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  buildE2eAlbumOneDualTrackDistinctVideosReleaseDetail,
  buildE2eReleaseDetailWithYoutubeVideoId,
} from "src/tests/msw/e2eReleaseDetailData";
import {
  E2E_ALBUM_ONE,
  E2E_DISCOGS_RELEASE_ID_ONE,
} from "src/tests/msw/e2eSession.constants";
import { createTestQueryClient } from "src/tests/utils/testQueryClient";
import {
  buildPlaylistTrackYoutubeOverrideTarget,
  createDiscogsEmbedResolver,
  resolveDiscogsEmbedForPlaylistTrack,
  resolvePlaylistTrackRowForDiscogsEmbed,
} from "src/utils/buildPlaylistTrackYoutubeOverrideTarget";

describe("buildPlaylistTrackYoutubeOverrideTarget", () => {
  it("maps playlist row fields for the YouTube override dialog", () => {
    const track = playlistTrackRowFactory.opening({
      youtube_id: "dQw4w9WgXcQ",
      youtube_id_user_set: true,
      discogs_release_id: 249_504,
    });

    expect(buildPlaylistTrackYoutubeOverrideTarget(track)).toEqual({
      trackKey: track.track_key,
      trackPosition: track.track_position,
      trackTitle: track.track_title,
      instanceId: String(track.instance_id),
      artist: track.artist,
      releaseTitle: track.release_title,
      discogsReleaseId: 249_504,
      initialYoutubeId: "dQw4w9WgXcQ",
      hasDefaultYoutubeEmbed: false,
      initialPreviewVideoId: "dQw4w9WgXcQ",
    });
  });

  it("treats empty youtube_id as unset", () => {
    const track = playlistTrackRowFactory.opening({ youtube_id: null });

    expect(buildPlaylistTrackYoutubeOverrideTarget(track)).toMatchObject({
      initialYoutubeId: null,
      hasDefaultYoutubeEmbed: false,
      initialPreviewVideoId: null,
    });
  });

  it("treats auto-synced youtube_id as unset for the override dialog", () => {
    const track = playlistTrackRowFactory.opening({
      youtube_id: "dQw4w9WgXcQ",
      youtube_id_user_set: false,
    });

    expect(
      buildPlaylistTrackYoutubeOverrideTarget(track, {
        discogsEmbedVideoId: "e2eNorm0001",
      }),
    ).toMatchObject({
      initialYoutubeId: null,
      hasDefaultYoutubeEmbed: true,
      initialPreviewVideoId: "e2eNorm0001",
    });
  });

  it("marks a Discogs embed default when provided and the row has no saved link", () => {
    const track = playlistTrackRowFactory.opening({ youtube_id: null });

    expect(
      buildPlaylistTrackYoutubeOverrideTarget(track, {
        discogsEmbedVideoId: "e2eNorm0001",
      }),
    ).toEqual({
      trackKey: track.track_key,
      trackPosition: track.track_position,
      trackTitle: track.track_title,
      instanceId: String(track.instance_id),
      artist: track.artist,
      releaseTitle: track.release_title,
      initialYoutubeId: null,
      hasDefaultYoutubeEmbed: true,
      initialPreviewVideoId: "e2eNorm0001",
    });
  });

  it("resolvePlaylistTrackRowForDiscogsEmbed fills discogs_release_id from the collection", () => {
    const release = releaseFactory.withDisplayDefaults({
      instance_id: "9001",
    });
    release.basic_information.id = E2E_DISCOGS_RELEASE_ID_ONE;
    const track = playlistTrackRowFactory.opening({
      discogs_release_id: null,
    });

    expect(resolvePlaylistTrackRowForDiscogsEmbed(track, [release])).toEqual({
      track_position: track.track_position,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    });
  });

  it("createDiscogsEmbedResolver dedupes concurrent fetches per release id", async () => {
    const queryClient = createTestQueryClient();
    const detail = buildE2eReleaseDetailWithYoutubeVideoId(
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_ALBUM_ONE,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );
    const fetchQuery = jest
      .spyOn(queryClient, "fetchQuery")
      .mockResolvedValue(detail);
    const resolveEmbed = createDiscogsEmbedResolver(queryClient, []);
    const row = {
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
      track_position: "A",
      instance_id: "9001",
    };

    const [first, second] = await Promise.all([
      resolveEmbed(row),
      resolveEmbed(row),
    ]);

    expect(first).toBe(E2E_EMBED_MOCK_VIDEO_IDS.normal);
    expect(second).toBe(E2E_EMBED_MOCK_VIDEO_IDS.normal);
    expect(fetchQuery).toHaveBeenCalledTimes(1);
  });

  it("createDiscogsEmbedResolver returns each track position's Discogs embed on the same release", async () => {
    const queryClient = createTestQueryClient();
    const detail = buildE2eAlbumOneDualTrackDistinctVideosReleaseDetail();
    const fetchQuery = jest
      .spyOn(queryClient, "fetchQuery")
      .mockResolvedValue(detail);
    const resolveEmbed = createDiscogsEmbedResolver(queryClient, []);

    const [trackA, trackB] = await Promise.all([
      resolveEmbed({
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
        track_position: "A",
        instance_id: "9001",
      }),
      resolveEmbed({
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
        track_position: "B",
        instance_id: "9001",
      }),
    ]);

    expect(trackA).toBe(E2E_EMBED_MOCK_VIDEO_IDS.normal);
    expect(trackB).toBe(E2E_EMBED_MOCK_VIDEO_IDS.normalAlt);
    expect(fetchQuery).toHaveBeenCalledTimes(1);
  });

  it("resolveDiscogsEmbedForPlaylistTrack reads a warm release-detail cache", async () => {
    const queryClient = createTestQueryClient();
    const detail = buildE2eReleaseDetailWithYoutubeVideoId(
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_ALBUM_ONE,
      E2E_EMBED_MOCK_VIDEO_IDS.normal,
    );

    queryClient.setQueryData(
      discogsReleaseQueryOptions(String(E2E_DISCOGS_RELEASE_ID_ONE)).queryKey,
      detail,
    );

    await expect(
      resolveDiscogsEmbedForPlaylistTrack(queryClient, {
        discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
        track_position: "A",
      }),
    ).resolves.toBe(E2E_EMBED_MOCK_VIDEO_IDS.normal);
  });
});
