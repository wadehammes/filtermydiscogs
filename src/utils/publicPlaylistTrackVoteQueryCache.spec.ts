import { describe, expect, it } from "@jest/globals";
import { PLAYLIST_TRACK_VOTE_UP } from "src/constants/playlistTrackVote.constants";
import {
  PlaylistQueryKeys,
  PublicPlaylistQueryKeys,
} from "src/hooks/queries/querykeys.constants";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { playlistTrackVoteResponseFactory } from "src/tests/factories/PlaylistTrackVoteResponse.factory";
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

const seedOwnerAndPublicPlaylistCaches = ({
  ownerUserId,
  playlistId,
  publicResponse,
}: {
  ownerUserId: number;
  playlistId: string;
  publicResponse: PublicPlaylistResponse;
}) => {
  const queryClient = createTestQueryClient();
  const ownerDetail = playlistDetailFactory.build({
    id: playlistId,
    tracks: publicResponse.tracks,
  });

  queryClient.setQueryData(
    PublicPlaylistQueryKeys.byId(playlistId),
    publicResponse,
  );
  queryClient.setQueryData(
    PlaylistQueryKeys.byUserAndId(ownerUserId, playlistId),
    ownerDetail,
  );

  return queryClient;
};

describe("publicPlaylistTrackVoteQueryCache", () => {
  it("when viewer votes and ownership match, publicPlaylistQueryDataEqualsForRender reports no render change", () => {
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

  it("when viewerIsOwner differs, publicPlaylistQueryDataEqualsForRender reports a render change", () => {
    const base = publicPlaylistResponseFactory.build({ viewerIsOwner: false });
    const next = { ...base, viewerIsOwner: true as const };

    expect(publicPlaylistQueryDataEqualsForRender(base, next)).toBe(false);
  });

  it("when SSR omits viewerIsOwner and API returns false, publicPlaylistQueryDataEqualsForRender reports no render change", () => {
    const base = publicPlaylistResponseFactory.build({ viewerIsOwner: false });
    const { viewerIsOwner: _removed, ...ssr } = base;
    const api = base;

    expect(publicPlaylistQueryDataEqualsForRender(ssr, api)).toBe(true);
  });

  it("when SSR omits viewerVote and API returns null, publicPlaylistQueryDataEqualsForRender reports no render change", () => {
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

  it("when hydration returns stale counts, mergePublicPlaylistResponsePreservingLocalVotes keeps local vote fields", () => {
    const trackKey = "9001:A1";
    const local = publicPlaylistResponseFactory.build({
      tracks: [
        playlistTrackRowFactory.viewerUpVote({
          track_key: trackKey,
          upCount: 2,
        }),
      ],
    });
    const server = publicPlaylistResponseFactory.build({
      tracks: [
        playlistTrackRowFactory.unvoted({
          track_key: trackKey,
          upCount: 1,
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

  it("when viewerIsOwner is omitted, publicPlaylistViewerContextIsHydrated is false", () => {
    const response = publicPlaylistResponseFactory.build({
      viewerIsOwner: false,
    });
    const { viewerIsOwner: _removed, ...partial } = response;

    expect(publicPlaylistViewerContextIsHydrated(partial)).toBe(false);
  });

  it("when viewerIsOwner is present, publicPlaylistViewerContextIsHydrated is true", () => {
    const response = publicPlaylistResponseFactory.build({
      viewerIsOwner: true,
    });

    expect(publicPlaylistViewerContextIsHydrated(response)).toBe(true);
  });

  it("when applying an up vote, applyOptimisticPlaylistTrackVoteInQueryCaches updates caches and rollback restores prior data", () => {
    const trackKey = "42:A1";
    const ownerUserId = 7;
    const playlistId = "playlist-1";
    const publicResponse = publicPlaylistResponseFactory.build({
      tracks: [playlistTrackRowFactory.unvoted({ track_key: trackKey })],
    });
    const queryClient = seedOwnerAndPublicPlaylistCaches({
      ownerUserId,
      playlistId,
      publicResponse,
    });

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

  it("when the server confirms a vote, patchPlaylistTrackVoteInQueryCaches writes counts into cached playlists", () => {
    const trackKey = "42:A1";
    const playlistId = "playlist-1";
    const ownerUserId = 9;
    const publicResponse = publicPlaylistResponseFactory.build({
      tracks: [playlistTrackRowFactory.viewerDownVote({ track_key: trackKey })],
    });
    const queryClient = seedOwnerAndPublicPlaylistCaches({
      ownerUserId,
      playlistId,
      publicResponse,
    });

    const serverVote = playlistTrackVoteResponseFactory.build({
      track_key: trackKey,
      upCount: 3,
      downCount: 0,
      viewerVote: PLAYLIST_TRACK_VOTE_UP,
    });

    patchPlaylistTrackVoteInQueryCaches(
      queryClient,
      playlistId,
      serverVote,
      ownerUserId,
    );

    const patchedPublic = queryClient.getQueryData<PublicPlaylistResponse>(
      PublicPlaylistQueryKeys.byId(playlistId),
    );
    expect(patchedPublic?.tracks[0]).toMatchObject({
      upCount: serverVote.upCount,
      downCount: serverVote.downCount,
      viewerVote: serverVote.viewerVote,
    });
  });
});
