import { playlistSummaryFactory } from "src/tests/factories/PlaylistSummary.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import {
  E2E_PLAYLIST_ID,
  E2E_PLAYLIST_MULTI_ID,
  E2E_PLAYLIST_MULTI_NAME,
  E2E_PLAYLIST_NAME,
  E2E_PLAYLIST_SAME_ALBUM_ID,
  E2E_PLAYLIST_SAME_ALBUM_NAME,
  E2E_PLAYLIST_SKIP_FORWARD_ID,
  E2E_PLAYLIST_SKIP_FORWARD_NAME,
  E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID,
  E2E_PLAYLIST_TRACK_INSTANCE_ID,
  E2E_PLAYLIST_TRACK_KEY,
  E2E_PLAYLIST_TRACK_POSITION,
  E2E_PLAYLIST_UNPLAYABLE_TRACK_INSTANCE_ID,
  E2E_PLAYLIST_UNPLAYABLE_TRACK_KEY,
  E2E_PLAYLIST_UNPLAYABLE_TRACK_TITLE,
  E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID,
} from "src/tests/msw/e2ePlaylist.constants";
import {
  e2eTrackTitle,
  e2eTrackTitleB,
} from "src/tests/msw/e2eReleaseDetailData";
import {
  E2E_ALBUM_ONE,
  E2E_ALBUM_ONE_INSTANCE_ID,
  E2E_ALBUM_THREE,
  E2E_ALBUM_TWO,
  E2E_DISCOGS_RELEASE_ID_ONE,
  E2E_DISCOGS_RELEASE_ID_THREE,
  E2E_DISCOGS_RELEASE_ID_TWO,
} from "src/tests/msw/e2eSession.constants";
import type { PlaylistDetail, PlaylistSummary } from "src/types/playlist.types";

const e2ePlaylistTrackTitle = e2eTrackTitle(E2E_ALBUM_ONE);

export const buildE2eDefaultPlaylistSummary = (): PlaylistSummary =>
  playlistSummaryFactory.build({
    id: E2E_PLAYLIST_ID,
    name: E2E_PLAYLIST_NAME,
    trackCount: 1,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  });

export const buildE2eDefaultPlaylistDetail = (): PlaylistDetail => ({
  id: E2E_PLAYLIST_ID,
  name: E2E_PLAYLIST_NAME,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  tracks: [
    playlistTrackRowFactory.build({
      track_key: E2E_PLAYLIST_TRACK_KEY,
      sort_order: 1,
      track_title: e2ePlaylistTrackTitle,
      track_position: E2E_PLAYLIST_TRACK_POSITION,
      instance_id: E2E_PLAYLIST_TRACK_INSTANCE_ID,
      artist: "Test Artist",
      release_title: E2E_ALBUM_ONE,
      youtube_id: E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    }),
  ],
});

const buildE2eMultiPlaylistTrackRow = (
  sortOrder: number,
  instanceId: string,
  albumTitle: string,
  discogsReleaseId: number,
  youtubeId: string | null,
  youtubeIdUserSet: boolean,
) => {
  const position = E2E_PLAYLIST_TRACK_POSITION;
  const trackTitle = e2eTrackTitle(albumTitle);

  return playlistTrackRowFactory.build({
    track_key: `${instanceId}:${position}`,
    sort_order: sortOrder,
    track_title: trackTitle,
    track_position: position,
    instance_id: instanceId,
    artist: "Test Artist",
    release_title: albumTitle,
    youtube_id: youtubeId,
    youtube_id_user_set: youtubeIdUserSet,
    discogs_release_id: discogsReleaseId,
  });
};

export const buildE2eMultiTrackPlaylistSummary = (): PlaylistSummary =>
  playlistSummaryFactory.build({
    id: E2E_PLAYLIST_MULTI_ID,
    name: E2E_PLAYLIST_MULTI_NAME,
    trackCount: 3,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  });

export const buildE2eMultiTrackPlaylistDetail = (): PlaylistDetail => ({
  id: E2E_PLAYLIST_MULTI_ID,
  name: E2E_PLAYLIST_MULTI_NAME,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  tracks: [
    buildE2eMultiPlaylistTrackRow(
      1,
      E2E_ALBUM_ONE_INSTANCE_ID,
      E2E_ALBUM_ONE,
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_PLAYLIST_STALE_YOUTUBE_VIDEO_ID,
      false,
    ),
    buildE2eMultiPlaylistTrackRow(
      2,
      "e2e-release-2",
      E2E_ALBUM_TWO,
      E2E_DISCOGS_RELEASE_ID_TWO,
      E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID,
      true,
    ),
    buildE2eMultiPlaylistTrackRow(
      3,
      "e2e-release-3",
      E2E_ALBUM_THREE,
      E2E_DISCOGS_RELEASE_ID_THREE,
      null,
      false,
    ),
  ],
});

export const buildE2eSameAlbumPlaylistSummary = (): PlaylistSummary =>
  playlistSummaryFactory.build({
    id: E2E_PLAYLIST_SAME_ALBUM_ID,
    name: E2E_PLAYLIST_SAME_ALBUM_NAME,
    trackCount: 2,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  });

export const buildE2eSameAlbumPlaylistDetail = (): PlaylistDetail => ({
  id: E2E_PLAYLIST_SAME_ALBUM_ID,
  name: E2E_PLAYLIST_SAME_ALBUM_NAME,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  tracks: [
    playlistTrackRowFactory.build({
      track_key: `${E2E_ALBUM_ONE_INSTANCE_ID}:A`,
      sort_order: 1,
      track_title: e2eTrackTitle(E2E_ALBUM_ONE),
      track_position: "A",
      instance_id: E2E_ALBUM_ONE_INSTANCE_ID,
      artist: "Test Artist",
      release_title: E2E_ALBUM_ONE,
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    }),
    playlistTrackRowFactory.build({
      track_key: `${E2E_ALBUM_ONE_INSTANCE_ID}:B`,
      sort_order: 2,
      track_title: e2eTrackTitleB(E2E_ALBUM_ONE),
      track_position: "B",
      instance_id: E2E_ALBUM_ONE_INSTANCE_ID,
      artist: "Test Artist",
      release_title: E2E_ALBUM_ONE,
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: E2E_DISCOGS_RELEASE_ID_ONE,
    }),
  ],
});

export const buildE2eSkipForwardPlaylistSummary = (): PlaylistSummary =>
  playlistSummaryFactory.build({
    id: E2E_PLAYLIST_SKIP_FORWARD_ID,
    name: E2E_PLAYLIST_SKIP_FORWARD_NAME,
    trackCount: 2,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
  });

export const buildE2eSkipForwardPlaylistDetail = (): PlaylistDetail => ({
  id: E2E_PLAYLIST_SKIP_FORWARD_ID,
  name: E2E_PLAYLIST_SKIP_FORWARD_NAME,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
  tracks: [
    playlistTrackRowFactory.build({
      track_key: E2E_PLAYLIST_UNPLAYABLE_TRACK_KEY,
      sort_order: 1,
      track_title: E2E_PLAYLIST_UNPLAYABLE_TRACK_TITLE,
      track_position: E2E_PLAYLIST_TRACK_POSITION,
      instance_id: E2E_PLAYLIST_UNPLAYABLE_TRACK_INSTANCE_ID,
      artist: "Test Artist",
      release_title: "E2E Missing Album",
      youtube_id: null,
      youtube_id_user_set: false,
      discogs_release_id: null,
    }),
    buildE2eMultiPlaylistTrackRow(
      2,
      "e2e-release-2",
      E2E_ALBUM_TWO,
      E2E_DISCOGS_RELEASE_ID_TWO,
      E2E_PLAYLIST_USER_SET_YOUTUBE_VIDEO_ID,
      true,
    ),
  ],
});
