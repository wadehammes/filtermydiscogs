import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  PLAYLIST_TRACK_VOTE_DOWN,
  PLAYLIST_TRACK_VOTE_UP,
} from "src/constants/playlistTrackVote.constants";
import { playlistTrackVoteCountsRowFactory } from "src/tests/factories/PlaylistTrackPrisma.factory";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { publicPlaylistRowFactory } from "src/tests/factories/PublicPlaylistRow.factory";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

jest.mock("src/lib/public-playlist-query.server", () => ({
  findPublicPlaylistById: jest.fn(),
}));

type DbModule = typeof import("src/lib/db");
type QueryModule = typeof import("src/lib/public-playlist-query.server");

let mockFindPublicPlaylistById: jest.MockedFunction<
  QueryModule["findPublicPlaylistById"]
>;
let attachViewerVotesToPlaylistTracks: typeof import("src/lib/playlist-track-vote.server")["attachViewerVotesToPlaylistTracks"];
let recordPublicPlaylistTrackVote: typeof import("src/lib/playlist-track-vote.server")["recordPublicPlaylistTrackVote"];
let mockPlaylistTracksFirst: jest.MockedFunction<
  DbModule["orm"]["PlaylistTracks"]["first"]
>;
let mockPlaylistTrackVotesAll: jest.MockedFunction<
  DbModule["orm"]["PlaylistTrackVotes"]["all"]
>;
let mockPlaylistTrackVotesFirst: jest.MockedFunction<
  DbModule["orm"]["PlaylistTrackVotes"]["first"]
>;
let mockPlaylistTracksUpdate: jest.MockedFunction<
  DbModule["orm"]["PlaylistTracks"]["update"]
>;
let mockTransaction: jest.MockedFunction<DbModule["db"]["transaction"]>;

beforeEach(async () => {
  jest.clearAllMocks();
  const voteModule = await import("src/lib/playlist-track-vote.server");
  attachViewerVotesToPlaylistTracks =
    voteModule.attachViewerVotesToPlaylistTracks;
  recordPublicPlaylistTrackVote = voteModule.recordPublicPlaylistTrackVote;
  const query = await import("src/lib/public-playlist-query.server");
  mockFindPublicPlaylistById = jest.mocked(query.findPublicPlaylistById);
  const db = await import("src/lib/db");
  mockPlaylistTracksFirst = jest.mocked(db.orm.PlaylistTracks.first);
  mockPlaylistTrackVotesAll = jest.mocked(db.orm.PlaylistTrackVotes.all);
  mockPlaylistTrackVotesFirst = jest.mocked(db.orm.PlaylistTrackVotes.first);
  mockPlaylistTracksUpdate = jest.mocked(db.orm.PlaylistTracks.update);
  mockTransaction = jest.mocked(db.db.transaction);
});

describe("playlist-track-vote.server", () => {
  it("when voter keys are absent, returns tracks without loading votes", async () => {
    const tracks = playlistTrackRowFactory.buildList(2);

    const result = await attachViewerVotesToPlaylistTracks(
      100,
      "playlist-1",
      tracks,
      null,
    );

    expect(result).toEqual(tracks);
    expect(mockPlaylistTrackVotesAll).not.toHaveBeenCalled();
  });

  it("when tracks are empty, returns an empty list without loading votes", async () => {
    const result = await attachViewerVotesToPlaylistTracks(
      100,
      "playlist-1",
      [],
      ["user:9"],
    );

    expect(result).toEqual([]);
    expect(mockPlaylistTrackVotesAll).not.toHaveBeenCalled();
  });

  it("when votes exist, attaches viewerVote on matching tracks", async () => {
    const track = playlistTrackRowFactory.build({ track_key: "99:B1" });
    mockPlaylistTrackVotesAll.mockResolvedValue([
      {
        trackKey: "99:B1",
        vote: PLAYLIST_TRACK_VOTE_UP,
        voterKey: "user:9",
      },
    ] as Awaited<ReturnType<typeof mockPlaylistTrackVotesAll>>);

    const [withVote] = await attachViewerVotesToPlaylistTracks(
      100,
      "playlist-1",
      [track],
      ["user:9"],
    );

    expect(withVote?.viewerVote).toBe(PLAYLIST_TRACK_VOTE_UP);
    expect(mockPlaylistTrackVotesAll).toHaveBeenCalled();
  });

  it("when both anonymous and signed-in votes exist, prefers the signed-in vote", async () => {
    const track = playlistTrackRowFactory.build({ track_key: "12:A1" });
    mockPlaylistTrackVotesAll.mockResolvedValue([
      {
        trackKey: "12:A1",
        vote: PLAYLIST_TRACK_VOTE_UP,
        voterKey: "anon:cookie",
      },
      {
        trackKey: "12:A1",
        vote: PLAYLIST_TRACK_VOTE_DOWN,
        voterKey: "user:9",
      },
    ] as Awaited<ReturnType<typeof mockPlaylistTrackVotesAll>>);

    const [withVote] = await attachViewerVotesToPlaylistTracks(
      100,
      "playlist-1",
      [track],
      ["anon:cookie", "user:9"],
    );

    expect(withVote?.viewerVote).toBe(PLAYLIST_TRACK_VOTE_DOWN);
  });

  it("returns current counts without persisting when the playlist owner votes", async () => {
    const playlist = publicPlaylistRowFactory.build({ user_id: 100 });
    const voteCounts = playlistTrackVoteCountsRowFactory.build({
      upCount: 2,
      downCount: 1,
    });
    mockFindPublicPlaylistById.mockResolvedValue(playlist);
    mockPlaylistTracksFirst.mockResolvedValue(
      voteCounts as Awaited<ReturnType<typeof mockPlaylistTracksFirst>>,
    );

    const result = await recordPublicPlaylistTrackVote({
      playlistId: playlist.id,
      trackKey: "1:A1",
      requestedVote: PLAYLIST_TRACK_VOTE_UP,
      voterKey: "user:100",
      viewerUserId: 100,
    });

    expect(result).toEqual({
      track_key: "1:A1",
      upCount: 2,
      downCount: 1,
      viewerVote: null,
    });
    expect(mockPlaylistTrackVotesFirst).not.toHaveBeenCalled();
    expect(mockTransaction).not.toHaveBeenCalled();
  });

  it("loads the prior vote inside the transaction before applying count deltas", async () => {
    const playlist = publicPlaylistRowFactory.build({ user_id: 100 });
    const voteCounts = playlistTrackVoteCountsRowFactory.build({
      upCount: 1,
      downCount: 0,
    });
    const updatedCounts = playlistTrackVoteCountsRowFactory.build({
      upCount: 0,
      downCount: 0,
    });
    mockFindPublicPlaylistById.mockResolvedValue(playlist);
    mockPlaylistTracksFirst.mockResolvedValue(
      voteCounts as Awaited<ReturnType<typeof mockPlaylistTracksFirst>>,
    );
    mockPlaylistTrackVotesFirst
      .mockResolvedValueOnce({
        vote: PLAYLIST_TRACK_VOTE_UP,
      } as Awaited<ReturnType<typeof mockPlaylistTrackVotesFirst>>)
      .mockResolvedValueOnce(null);
    mockPlaylistTracksUpdate.mockResolvedValue(
      updatedCounts as Awaited<ReturnType<typeof mockPlaylistTracksUpdate>>,
    );

    await recordPublicPlaylistTrackVote({
      playlistId: playlist.id,
      trackKey: "1:A1",
      requestedVote: PLAYLIST_TRACK_VOTE_UP,
      voterKey: "anon:abc",
    });

    expect(mockTransaction).toHaveBeenCalled();
    expect(mockPlaylistTrackVotesFirst).toHaveBeenCalled();
  });

  it("creates an up vote and increments up_count for visitors", async () => {
    const playlist = publicPlaylistRowFactory.build({ user_id: 100 });
    const voteCounts = playlistTrackVoteCountsRowFactory.build({
      upCount: 0,
      downCount: 0,
    });
    const updatedCounts = playlistTrackVoteCountsRowFactory.build({
      upCount: 1,
      downCount: 0,
    });
    mockFindPublicPlaylistById.mockResolvedValue(playlist);
    mockPlaylistTracksFirst.mockResolvedValue(
      voteCounts as Awaited<ReturnType<typeof mockPlaylistTracksFirst>>,
    );
    mockPlaylistTrackVotesFirst.mockResolvedValue(null);
    mockPlaylistTracksUpdate.mockResolvedValue(
      updatedCounts as Awaited<ReturnType<typeof mockPlaylistTracksUpdate>>,
    );

    const result = await recordPublicPlaylistTrackVote({
      playlistId: playlist.id,
      trackKey: "1:A1",
      requestedVote: PLAYLIST_TRACK_VOTE_UP,
      voterKey: "anon:abc",
    });

    expect(result).toEqual({
      track_key: "1:A1",
      upCount: 1,
      downCount: 0,
      viewerVote: PLAYLIST_TRACK_VOTE_UP,
    });
    expect(mockTransaction).toHaveBeenCalled();
  });
});
