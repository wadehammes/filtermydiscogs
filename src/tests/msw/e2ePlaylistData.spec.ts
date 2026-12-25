import { describe, expect, it } from "@jest/globals";
import {
  E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID,
  E2E_PLAYLIST_TRACK_KEY,
  E2E_PLAYLIST_UNPLAYABLE_TRACK_KEY,
  E2E_PLAYLIST_UNPLAYABLE_TRACK_TITLE,
  E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID,
} from "src/tests/msw/e2ePlaylist.constants";
import {
  buildE2eDefaultPlaylistDetail,
  buildE2eMultiTrackPlaylistDetail,
  buildE2eSameAlbumPlaylistDetail,
  buildE2eSkipForwardPlaylistDetail,
} from "src/tests/msw/e2ePlaylistData";
import {
  E2E_ALBUM_ONE,
  E2E_ALBUM_ONE_INSTANCE_ID,
  E2E_ALBUM_TWO,
  E2E_DISCOGS_RELEASE_ID_ONE,
} from "src/tests/msw/e2eSession.constants";

describe("e2ePlaylistData", () => {
  it("buildE2eDefaultPlaylistDetail seeds a stale saved youtube_id on the in-collection track", () => {
    const detail = buildE2eDefaultPlaylistDetail();
    const track = detail.tracks.find(
      (row) => row.track_key === E2E_PLAYLIST_TRACK_KEY,
    );

    expect(track?.youtube_id).toBe(E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID);
    expect(track?.youtube_id_user_set).toBe(false);
    expect(track?.discogs_release_id).toBe(E2E_DISCOGS_RELEASE_ID_ONE);
  });

  it("buildE2eMultiTrackPlaylistDetail seeds user-set and stale rows across three collection albums", () => {
    const detail = buildE2eMultiTrackPlaylistDetail();

    expect(detail.tracks).toHaveLength(3);
    expect(detail.tracks[0]?.youtube_id_user_set).toBe(false);
    expect(detail.tracks[0]?.youtube_id).toBe(
      E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID,
    );

    const userSetRow = detail.tracks.find(
      (row) => row.release_title === E2E_ALBUM_TWO,
    );
    expect(userSetRow?.youtube_id_user_set).toBe(true);
    expect(userSetRow?.youtube_id).toBe(E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID);

    expect(detail.tracks[2]?.youtube_id).toBeNull();
    expect(detail.tracks[2]?.youtube_id_user_set).toBe(false);
  });

  it("buildE2eSameAlbumPlaylistDetail seeds two auto-sync rows on album one positions A and B", () => {
    const detail = buildE2eSameAlbumPlaylistDetail();

    expect(detail.tracks).toHaveLength(2);
    expect(detail.tracks[0]).toMatchObject({
      instance_id: E2E_ALBUM_ONE_INSTANCE_ID,
      track_position: "A",
      release_title: E2E_ALBUM_ONE,
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    });
    expect(detail.tracks[1]).toMatchObject({
      instance_id: E2E_ALBUM_ONE_INSTANCE_ID,
      track_position: "B",
      release_title: E2E_ALBUM_ONE,
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    });
  });

  it("buildE2eSkipForwardPlaylistDetail seeds an unplayable first row and a later user-set playable row", () => {
    const detail = buildE2eSkipForwardPlaylistDetail();

    expect(detail.tracks).toHaveLength(2);
    expect(detail.tracks[0]).toMatchObject({
      track_key: E2E_PLAYLIST_UNPLAYABLE_TRACK_KEY,
      track_title: E2E_PLAYLIST_UNPLAYABLE_TRACK_TITLE,
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: null,
    });
    expect(detail.tracks[1]).toMatchObject({
      release_title: E2E_ALBUM_TWO,
      youtube_id: E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID,
      youtube_id_user_set: true,
    });
  });
});
