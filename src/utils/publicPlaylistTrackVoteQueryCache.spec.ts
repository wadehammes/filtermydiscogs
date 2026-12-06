import { describe, expect, it } from "@jest/globals";
import {
  PLAYLIST_TRACK_VOTE_DOWN,
  PLAYLIST_TRACK_VOTE_UP,
} from "src/constants/playlistTrackVote.constants";
import {
  PlaylistQueryKeys,
  PublicPlaylistQueryKeys,
} from "src/hooks/queries/querykeys.constants";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { publicPlaylistResponseFactory } from "src/tests/factories/PublicPlaylistResponse.factory";
import { createTestQueryClient } from "src/tests/utils/testQueryClient";
import type {
  PlaylistTrackRow,
  PublicPlaylistResponse,
} from "src/types/playlist.types";
import {
  applyOptimisticPlaylistTrackVoteInQueryCaches,
  mergePublicPlaylistResponsePreservingLocalVotes,
  patchPlaylistTrackVoteInQueryCaches,
  publicPlaylistQueryDataEqualsForRender,
  publicPlaylistViewerContextIsHydrated,
  rollbackOptimisticPlaylistTrackVoteInQueryCaches,
} from "src/utils/publicPlaylistTrackVoteQueryCache";

describe("publicPlaylistQueryDataEqualsForRender", () => {
  it("when viewer votes and ownership match, reports no render change", () => {
    const response = publicPlaylistResponseFactory.build({
      viewerIsOwner: false,
    });

    expect(
      publicPlaylistQueryDataEqualsForRender(response, {
        ...response,
        playlist: { ...response.playlist, name: "Renamed on server only" },
      }),
    ).toBe(true);
  });

  it("when viewerIsOwner differs, reports a render change", () => {
    const base = publicPlaylistResponseFactory.build({ viewerIsOwner: false });
    const next = { ...base, viewerIsOwner: true as const };

    expect(publicPlaylistQueryDataEqualsForRender(base, next)).toBe(false);
  });

  it("when SSR omits viewerIsOwner and API returns false, reports no render change", () => {
    const base = publicPlaylistResponseFactory.build({ viewerIsOwner: false });
    const { viewerIsOwner: _removed, ...ssr } = base;
    const api = base;

    expect(publicPlaylistQueryDataEqualsForRender(ssr, api)).toBe(true);
  });

  it("when SSR omits viewerVote and API returns null, reports no render change", () => {
    const track = playlistTrackRowFactory.opening({
      track_key: "9001:A1",
    });
    const base = publicPlaylistResponseFactory.build({
      tracks: [track],
    });
    const ssrTrack = { ...track };
    const apiTrack: PlaylistTrackRow = { ...track, viewerVote: null };
    const ssr: PublicPlaylistResponse = {
      ...base,
      tracks: [ssrTrack],
    };
    const api: PublicPlaylistResponse = {
      ...base,
      tracks: [apiTrack],
    };

    expect(publicPlaylistQueryDataEqualsForRender(ssr, api)).toBe(true);
  });
});

describe("mergePublicPlaylistResponsePreservingLocalVotes", () => {
  it("keeps local vote fields when hydration returns stale counts", () => {
    const trackKey = "9001:A1";
    const local = publicPlaylistResponseFactory.build({
      tracks: [
        playlistTrackRowFactory.opening({
          track_key: trackKey,
          upCount: 2,
          downCount: 0,
          viewerVote: PLAYLIST_TRACK_VOTE_UP,
        }),
      ],
    });
    const server = publicPlaylistResponseFactory.build({
      tracks: [
        playlistTrackRowFactory.opening({
          track_key: trackKey,
          upCount: 1,
          downCount: 0,
          viewerVote: null,
        }),
      ],
    });

    const merged = mergePublicPlaylistResponsePreservingLocalVotes(
      local,
      server,
    );

    expect(merged.tracks[0]?.upCount).toBe(2);
    expect(merged.tracks[0]?.viewerVote).toBe(PLAYLIST_TRACK_VOTE_UP);
  });
});

describe("publicPlaylistViewerContextIsHydrated", () => {
  it("is false when viewerIsOwner is omitted", () => {
    const response = publicPlaylistResponseFactory.build({
      viewerIsOwner: false,
    });
    const { viewerIsOwner: _removed, ...partial } = response;

    expect(publicPlaylistViewerContextIsHydrated(partial)).toBe(false);
  });

  it("is true when viewerIsOwner is present", () => {
    const response = publicPlaylistResponseFactory.build({
      viewerIsOwner: true,
    });

    expect(publicPlaylistViewerContextIsHydrated(response)).toBe(true);
  });
});

describe("applyOptimisticPlaylistTrackVoteInQueryCaches", () => {
  it("updates public and owner caches for a new up vote", () => {
    const trackKey = "42:A1";
    const ownerUserId = 7;
    const playlistId = "playlist-1";
    const publicResponse = publicPlaylistResponseFactory.build({
      tracks: [
        playlistTrackRowFactory.opening({
          track_key: trackKey,
          upCount: 0,
          downCount: 0,
          viewerVote: null,
        }),
      ],
    });
    const ownerDetail = playlistDetailFactory.build({
      id: playlistId,
      tracks: publicResponse.tracks,
    });
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(
      PublicPlaylistQueryKeys.byId(playlistId),
      publicResponse,
    );
    queryClient.setQueryData(
      PlaylistQueryKeys.byUserAndId(ownerUserId, playlistId),
      ownerDetail,
    );

    const context = applyOptimisticPlaylistTrackVoteInQueryCaches(
      queryClient,
      playlistId,
      trackKey,
      PLAYLIST_TRACK_VOTE_UP,
      ownerUserId,
    );

    const updatedPublic = queryClient.getQueryData<PublicPlaylistResponse>(
      PublicPlaylistQueryKeys.byId(playlistId),
    );
    expect(updatedPublic?.tracks[0]?.upCount).toBe(1);
    expect(updatedPublic?.tracks[0]?.viewerVote).toBe(PLAYLIST_TRACK_VOTE_UP);

    rollbackOptimisticPlaylistTrackVoteInQueryCaches(queryClient, context);

    expect(
      queryClient.getQueryData(PublicPlaylistQueryKeys.byId(playlistId)),
    ).toEqual(publicResponse);
  });
});

describe("patchPlaylistTrackVoteInQueryCaches", () => {
  it("writes server vote counts into cached playlists", () => {
    const trackKey = "42:A1";
    const playlistId = "playlist-1";
    const ownerUserId = 9;
    const publicResponse = publicPlaylistResponseFactory.build({
      tracks: [
        playlistTrackRowFactory.opening({
          track_key: trackKey,
          upCount: 0,
          downCount: 1,
          viewerVote: PLAYLIST_TRACK_VOTE_DOWN,
        }),
      ],
    });
    const ownerDetail = playlistDetailFactory.build({
      id: playlistId,
      tracks: publicResponse.tracks,
    });
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(
      PublicPlaylistQueryKeys.byId(playlistId),
      publicResponse,
    );
    queryClient.setQueryData(
      PlaylistQueryKeys.byUserAndId(ownerUserId, playlistId),
      ownerDetail,
    );

    patchPlaylistTrackVoteInQueryCaches(
      queryClient,
      playlistId,
      {
        ok: true,
        track_key: trackKey,
        upCount: 3,
        downCount: 0,
        viewerVote: PLAYLIST_TRACK_VOTE_UP,
      },
      ownerUserId,
    );

    const patchedPublic = queryClient.getQueryData<PublicPlaylistResponse>(
      PublicPlaylistQueryKeys.byId(playlistId),
    );
    expect(patchedPublic?.tracks[0]).toMatchObject({
      upCount: 3,
      downCount: 0,
      viewerVote: PLAYLIST_TRACK_VOTE_UP,
    });
  });
});
