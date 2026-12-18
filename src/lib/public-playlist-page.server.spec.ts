import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { publicPlaylistResponseFactory } from "src/tests/factories/PublicPlaylistResponse.factory";
import type { PublicPlaylistResponse } from "src/types/playlist.types";

jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));

jest.mock("src/lib/public-playlist.server", () => ({
  getPublicPlaylistForPage: jest.fn(),
  getPublicPlaylistMetadataForPage: jest.fn(),
}));

jest.mock("src/lib/public-share-e2e.server", () => ({
  getE2eDemoPublicShareMetadataResolved: jest.fn(() => null),
}));

jest.mock("src/lib/public-share-metadata.server", () => ({
  buildPublicSharePageMetadata: jest.fn(() => ({ title: "Playlist" })),
}));

describe("public-playlist-page.server", () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it("when e2e demo metadata resolves, returns the e2e load result", async () => {
    const e2eModule = jest.requireMock<
      typeof import("src/lib/public-share-e2e.server")
    >("src/lib/public-share-e2e.server");
    const e2eResolved = {
      name: "Demo playlist",
      username: "demo",
      itemCount: 3,
    };
    jest
      .mocked(e2eModule.getE2eDemoPublicShareMetadataResolved)
      .mockReturnValue(e2eResolved);

    const {
      loadPublicPlaylistPageData,
      resolvePublicPlaylistShareMetadataResolved,
    } = await import("src/lib/public-playlist-page.server");
    const playlistId = "11111111-2222-3333-4444-555555555555";
    const loaded = await loadPublicPlaylistPageData(playlistId);

    expect(loaded).toEqual({ kind: "e2e", e2eResolved });
    expect(resolvePublicPlaylistShareMetadataResolved(loaded)).toBe(
      e2eResolved,
    );
  });

  it("when the full payload loads, resolves share metadata from tracks", async () => {
    const playlistServer = jest.requireMock<
      typeof import("src/lib/public-playlist.server")
    >("src/lib/public-playlist.server");
    const playlistId = "22222222-3333-4444-5555-666666666666";
    const payload = publicPlaylistResponseFactory.build({
      playlist: {
        id: playlistId,
        name: "Night mixes",
        username: "dj-set",
        publicDescription: "For late listening",
      } as PublicPlaylistResponse["playlist"],
    });
    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockResolvedValue(payload);

    const {
      loadPublicPlaylistPageData,
      resolvePublicPlaylistShareMetadataResolved,
    } = await import("src/lib/public-playlist-page.server");
    const loaded = await loadPublicPlaylistPageData(playlistId);
    const resolved = resolvePublicPlaylistShareMetadataResolved(loaded);

    expect(loaded.kind).toBe("full");
    expect(resolved).toEqual({
      name: "Night mixes",
      username: "dj-set",
      itemCount: payload.tracks.length,
      publicDescription: "For late listening",
      facetSummaryLine: expect.any(String),
      facetKeywords: expect.any(Array),
    });
  });

  it("when the page payload is missing, returns not_found", async () => {
    const playlistServer = jest.requireMock<
      typeof import("src/lib/public-playlist.server")
    >("src/lib/public-playlist.server");
    const playlistId = "22222222-3333-4444-5555-666666666666";
    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockResolvedValue(null);

    const { loadPublicPlaylistPageData } = await import(
      "src/lib/public-playlist-page.server"
    );

    await expect(loadPublicPlaylistPageData(playlistId)).resolves.toEqual({
      kind: "not_found",
    });
  });

  it("when payload load throws but metadata resolves, returns metadata_only", async () => {
    const playlistServer = jest.requireMock<
      typeof import("src/lib/public-playlist.server")
    >("src/lib/public-playlist.server");
    const playlistId = "22222222-3333-4444-5555-666666666666";
    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockRejectedValue(new Error("database unavailable"));
    jest
      .mocked(playlistServer.getPublicPlaylistMetadataForPage)
      .mockResolvedValue({
        playlist: {
          name: "Fallback name",
          username: "collector",
          publicDescription: null,
        },
        trackCount: 4,
      });

    const {
      loadPublicPlaylistPageData,
      resolvePublicPlaylistShareMetadataResolved,
    } = await import("src/lib/public-playlist-page.server");
    const loaded = await loadPublicPlaylistPageData(playlistId);

    expect(loaded.kind).toBe("metadata_only");
    expect(resolvePublicPlaylistShareMetadataResolved(loaded)).toEqual({
      name: "Fallback name",
      username: "collector",
      itemCount: 4,
      publicDescription: null,
    });
  });

  it("when payload and metadata fallbacks fail, returns not_found", async () => {
    const playlistServer = jest.requireMock<
      typeof import("src/lib/public-playlist.server")
    >("src/lib/public-playlist.server");
    const playlistId = "22222222-3333-4444-5555-666666666666";
    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockRejectedValue(new Error("database unavailable"));
    jest
      .mocked(playlistServer.getPublicPlaylistMetadataForPage)
      .mockRejectedValue(new Error("still down"));

    const {
      loadPublicPlaylistPageData,
      resolvePublicPlaylistShareMetadataResolved,
    } = await import("src/lib/public-playlist-page.server");
    const loaded = await loadPublicPlaylistPageData(playlistId);

    expect(loaded).toEqual({ kind: "not_found" });
    expect(resolvePublicPlaylistShareMetadataResolved(loaded)).toBeNull();
  });

  it("resolvePublicPlaylistPageMetadata returns unavailable metadata when share metadata is missing", async () => {
    const playlistServer = jest.requireMock<
      typeof import("src/lib/public-playlist.server")
    >("src/lib/public-playlist.server");
    const playlistId = "99999999-9999-9999-9999-999999999999";
    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockResolvedValue(null);
    jest
      .mocked(playlistServer.getPublicPlaylistMetadataForPage)
      .mockResolvedValue(null);

    const { resolvePublicPlaylistPageMetadata } = await import(
      "src/lib/public-playlist-page.server"
    );

    const metadata = await resolvePublicPlaylistPageMetadata(playlistId);

    expect(metadata.title).toContain("Public playlist unavailable");
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("resolvePublicPlaylistPageMetadata builds share page metadata", async () => {
    const playlistServer = jest.requireMock<
      typeof import("src/lib/public-playlist.server")
    >("src/lib/public-playlist.server");
    const metadataModule = jest.requireMock<
      typeof import("src/lib/public-share-metadata.server")
    >("src/lib/public-share-metadata.server");
    const playlistId = "22222222-3333-4444-5555-666666666666";
    jest.mocked(playlistServer.getPublicPlaylistForPage).mockResolvedValue(
      publicPlaylistResponseFactory.build({
        playlist: {
          id: playlistId,
          name: "Mixtape",
          username: "host",
          publicDescription: null,
        } as PublicPlaylistResponse["playlist"],
      }),
    );

    const { resolvePublicPlaylistPageMetadata } = await import(
      "src/lib/public-playlist-page.server"
    );

    await resolvePublicPlaylistPageMetadata(playlistId);

    expect(metadataModule.buildPublicSharePageMetadata).toHaveBeenCalledWith({
      kind: "playlist",
      id: playlistId,
      resolved: expect.objectContaining({
        name: "Mixtape",
        username: "host",
      }),
    });
  });
});
