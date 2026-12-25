import { HttpResponse, http } from "msw";
import {
  E2E_PLAYLIST_ID,
  E2E_PLAYLIST_MULTI_ID,
  E2E_PLAYLIST_SAME_ALBUM_ID,
  E2E_PLAYLIST_SKIP_FORWARD_ID,
} from "src/tests/msw/e2ePlaylist.constants";
import {
  buildE2eDefaultPlaylistDetail,
  buildE2eDefaultPlaylistSummary,
  buildE2eMultiTrackPlaylistDetail,
  buildE2eMultiTrackPlaylistSummary,
  buildE2eSameAlbumPlaylistDetail,
  buildE2eSameAlbumPlaylistSummary,
  buildE2eSkipForwardPlaylistDetail,
  buildE2eSkipForwardPlaylistSummary,
} from "src/tests/msw/e2ePlaylistData";
import type { PlaylistDetail } from "src/types/playlist.types";

export const createDefaultPlaylistApiHandlers = () => {
  const summary = buildE2eDefaultPlaylistSummary();
  const multiSummary = buildE2eMultiTrackPlaylistSummary();
  const sameAlbumSummary = buildE2eSameAlbumPlaylistSummary();
  const skipForwardSummary = buildE2eSkipForwardPlaylistSummary();
  const detail: PlaylistDetail = buildE2eDefaultPlaylistDetail();
  const multiDetail = buildE2eMultiTrackPlaylistDetail();
  const sameAlbumDetail = buildE2eSameAlbumPlaylistDetail();
  const skipForwardDetail = buildE2eSkipForwardPlaylistDetail();

  return [
    http.get("/api/playlists", () =>
      HttpResponse.json({
        playlists: [
          summary,
          multiSummary,
          sameAlbumSummary,
          skipForwardSummary,
        ],
      }),
    ),
    http.get("/api/playlists/:playlistId", ({ params }) => {
      if (params.playlistId === E2E_PLAYLIST_ID) {
        return HttpResponse.json({ playlist: detail });
      }

      if (params.playlistId === E2E_PLAYLIST_MULTI_ID) {
        return HttpResponse.json({ playlist: multiDetail });
      }

      if (params.playlistId === E2E_PLAYLIST_SAME_ALBUM_ID) {
        return HttpResponse.json({ playlist: sameAlbumDetail });
      }

      if (params.playlistId === E2E_PLAYLIST_SKIP_FORWARD_ID) {
        return HttpResponse.json({ playlist: skipForwardDetail });
      }

      return HttpResponse.json({ error: "Not found" }, { status: 404 });
    }),
  ];
};
