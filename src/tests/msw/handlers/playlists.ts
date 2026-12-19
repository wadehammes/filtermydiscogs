import { HttpResponse, http } from "msw";
import {
  E2E_PLAYLIST_ID,
  E2E_PLAYLIST_MULTI_ID,
} from "src/tests/msw/e2ePlaylist.constants";
import {
  buildE2eDefaultPlaylistDetail,
  buildE2eDefaultPlaylistSummary,
  buildE2eMultiTrackPlaylistDetail,
  buildE2eMultiTrackPlaylistSummary,
} from "src/tests/msw/e2ePlaylistData";
import type { PlaylistDetail } from "src/types/playlist.types";

export const createDefaultPlaylistApiHandlers = () => {
  const summary = buildE2eDefaultPlaylistSummary();
  const multiSummary = buildE2eMultiTrackPlaylistSummary();
  const detail: PlaylistDetail = buildE2eDefaultPlaylistDetail();
  const multiDetail = buildE2eMultiTrackPlaylistDetail();

  return [
    http.get("/api/playlists", () =>
      HttpResponse.json({ playlists: [summary, multiSummary] }),
    ),
    http.get("/api/playlists/:playlistId", ({ params }) => {
      if (params.playlistId === E2E_PLAYLIST_ID) {
        return HttpResponse.json({ playlist: detail });
      }

      if (params.playlistId === E2E_PLAYLIST_MULTI_ID) {
        return HttpResponse.json({ playlist: multiDetail });
      }

      return HttpResponse.json({ error: "Not found" }, { status: 404 });
    }),
  ];
};
