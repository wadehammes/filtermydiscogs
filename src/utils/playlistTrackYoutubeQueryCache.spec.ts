import { describe, expect, it } from "@jest/globals";
import { QueryClient } from "@tanstack/react-query";
import { PlaylistQueryKeys } from "src/hooks/queries/querykeys.constants";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import type { PlaylistDetail } from "src/types/playlist.types";
import { patchPlaylistTrackYoutubeInUserPlaylistCaches } from "src/utils/playlistTrackYoutubeQueryCache";

describe("playlistTrackYoutubeQueryCache", () => {
  it("patchPlaylistTrackYoutubeInUserPlaylistCaches updates youtube_id on every cached playlist detail that includes the track", () => {
    const queryClient = new QueryClient();
    const userId = "user-7";
    const sharedTrack = playlistTrackRowFactory.opening({
      track_key: "9001:A1",
      youtube_id: null,
    });
    const playlistA = playlistDetailFactory.withTracks([sharedTrack], {
      id: "playlist-a",
    });
    const playlistB = playlistDetailFactory.withTracks(
      [
        sharedTrack,
        playlistTrackRowFactory.opening({
          track_key: "9001:B1",
          track_position: "B1",
        }),
      ],
      { id: "playlist-b" },
    );
    const unrelated = playlistDetailFactory.withTracks(
      [
        playlistTrackRowFactory.opening({
          track_key: "4040:C1",
          instance_id: "4040",
          youtube_id: null,
        }),
      ],
      { id: "playlist-c" },
    );

    queryClient.setQueryData<PlaylistDetail>(
      PlaylistQueryKeys.byUserAndId(userId, playlistA.id),
      playlistA,
    );
    queryClient.setQueryData<PlaylistDetail>(
      PlaylistQueryKeys.byUserAndId(userId, playlistB.id),
      playlistB,
    );
    queryClient.setQueryData<PlaylistDetail>(
      PlaylistQueryKeys.byUserAndId(userId, unrelated.id),
      unrelated,
    );

    patchPlaylistTrackYoutubeInUserPlaylistCaches(
      queryClient,
      userId,
      sharedTrack.track_key,
      "dQw4w9WgXcQ",
      false,
    );

    expect(
      queryClient.getQueryData<PlaylistDetail>(
        PlaylistQueryKeys.byUserAndId(userId, playlistA.id),
      )?.tracks[0],
    ).toMatchObject({
      youtube_id: "dQw4w9WgXcQ",
      youtube_id_user_set: false,
    });
    expect(
      queryClient.getQueryData<PlaylistDetail>(
        PlaylistQueryKeys.byUserAndId(userId, playlistB.id),
      )?.tracks[0]?.youtube_id,
    ).toBe("dQw4w9WgXcQ");
    expect(
      queryClient.getQueryData<PlaylistDetail>(
        PlaylistQueryKeys.byUserAndId(userId, unrelated.id),
      )?.tracks[0]?.youtube_id,
    ).toBeNull();
  });
});
