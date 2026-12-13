import { describe, expect, it } from "@jest/globals";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import {
  buildPlaylistDrawerStatsFromDetail,
  listPlaylistDrawerStatEntriesFromDetail,
} from "src/utils/playlistDrawerStats";

describe("playlistDrawerStats", () => {
  it("aggregates public engagement counts", () => {
    const playlist = playlistDetailFactory.withTracks([], {
      private: false,
      publicViewCount: 10,
      publicPlayCount: 3,
    });

    expect(buildPlaylistDrawerStatsFromDetail(playlist)).toEqual({
      isPublic: true,
      publicViewCount: 10,
      publicPlayCount: 3,
    });
  });

  it("lists public engagement stats for public playlists", () => {
    const playlist = playlistDetailFactory.withTracks([], {
      private: false,
      publicViewCount: 4,
      publicPlayCount: 0,
    });

    expect(listPlaylistDrawerStatEntriesFromDetail(playlist)).toEqual([
      { id: "views", label: "Views", value: "4" },
      { id: "plays", label: "Plays", value: "0" },
    ]);
  });

  it("omits public stats for private playlists", () => {
    expect(
      listPlaylistDrawerStatEntriesFromDetail(
        playlistDetailFactory.build({ private: true, tracks: [] }),
      ),
    ).toEqual([]);
  });
});
