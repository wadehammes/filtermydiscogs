import { beforeEach, describe, expect, it, jest } from "@jest/globals";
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
let recordPublicPlaylistView: typeof import("src/lib/playlist-engagement.server")["recordPublicPlaylistView"];
let recordPublicPlaylistPlay: typeof import("src/lib/playlist-engagement.server")["recordPublicPlaylistPlay"];
let mockPlaylistsUpdate: jest.MockedFunction<
  DbModule["orm"]["Playlists"]["updateFirst"]
>;

beforeEach(async () => {
  jest.clearAllMocks();
  const engagement = await import("src/lib/playlist-engagement.server");
  recordPublicPlaylistView = engagement.recordPublicPlaylistView;
  recordPublicPlaylistPlay = engagement.recordPublicPlaylistPlay;
  const query = await import("src/lib/public-playlist-query.server");
  mockFindPublicPlaylistById = jest.mocked(query.findPublicPlaylistById);
  const db = await import("src/lib/db");
  mockPlaylistsUpdate = jest.mocked(db.orm.Playlists.updateFirst);
});

describe("playlist-engagement.server", () => {
  it("increments public view count for non-owner viewers", async () => {
    const row = publicPlaylistRowFactory.build({
      user_id: 100,
      public_view_count: 2,
      public_play_count: 1,
    });
    mockFindPublicPlaylistById.mockResolvedValue(row);

    const stats = await recordPublicPlaylistView(row.id, 200);

    expect(stats).toEqual({ publicViewCount: 3, publicPlayCount: 1 });
    expect(mockPlaylistsUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        publicViewCount: 3,
        publicPlayCount: 1,
      }),
    );
  });

  it("returns current stats without incrementing for the playlist owner", async () => {
    const row = publicPlaylistRowFactory.build({
      user_id: 100,
      public_view_count: 4,
      public_play_count: 2,
    });
    mockFindPublicPlaylistById.mockResolvedValue(row);

    const stats = await recordPublicPlaylistView(row.id, 100);

    expect(stats).toEqual({ publicViewCount: 4, publicPlayCount: 2 });
    expect(mockPlaylistsUpdate).not.toHaveBeenCalled();
  });

  it("returns current stats without incrementing play count for the playlist owner", async () => {
    const row = publicPlaylistRowFactory.build({
      user_id: 100,
      public_play_count: 2,
    });
    mockFindPublicPlaylistById.mockResolvedValue(row);

    const stats = await recordPublicPlaylistPlay(row.id, 100);

    expect(stats).toEqual({
      publicViewCount: row.public_view_count,
      publicPlayCount: 2,
    });
    expect(mockPlaylistsUpdate).not.toHaveBeenCalled();
  });

  it("increments public play count for anonymous listeners", async () => {
    const row = publicPlaylistRowFactory.build({ user_id: 55 });
    mockFindPublicPlaylistById.mockResolvedValue(row);

    const stats = await recordPublicPlaylistPlay(row.id, null);

    expect(stats).toEqual({
      publicViewCount: row.public_view_count,
      publicPlayCount: 1,
    });
    expect(mockPlaylistsUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        publicViewCount: row.public_view_count,
        publicPlayCount: 1,
      }),
    );
  });
});
