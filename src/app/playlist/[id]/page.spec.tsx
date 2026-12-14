import { beforeEach, describe, expect, it, jest } from "@jest/globals";

jest.mock("next/navigation", () => ({
  notFound: jest.fn(),
}));

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock("src/components/PublicPlaylist/PublicPlaylist.component", () => ({
  PublicPlaylistPage: () => null,
}));

jest.mock("src/components/StructuredData/JsonLdScript.server", () => ({
  JsonLdScript: () => null,
}));

jest.mock("src/lib/public-share-e2e.server", () => ({
  getE2eDemoPublicShareMetadataResolved: jest.fn(),
  shouldNotFoundPublicSharePage: jest.fn(),
}));

jest.mock("src/lib/public-share-metadata.server", () => ({
  buildPublicSharePageMetadata: jest.fn(),
}));

jest.mock("src/utils/structuredData/buildPublicPlaylistJsonLd", () => ({
  buildPublicPlaylistJsonLd: jest.fn(),
}));

jest.mock("src/lib/public-playlist.server", () => ({
  getPublicPlaylistForPage: jest.fn(),
  getPublicPlaylistIdsForStaticGeneration: jest.fn(),
  getPublicPlaylistMetadataForPage: jest.fn(),
  PUBLIC_PLAYLIST_BUILD_PRERENDER_LIMIT: 13,
}));

type PublicPlaylistServerModule =
  typeof import("src/lib/public-playlist.server");

describe("PublicPlaylistPage generateStaticParams", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("loads public playlist ids for static generation", async () => {
    const publicPlaylistServer = jest.requireMock<PublicPlaylistServerModule>(
      "src/lib/public-playlist.server",
    );
    jest
      .mocked(publicPlaylistServer.getPublicPlaylistIdsForStaticGeneration)
      .mockResolvedValue(["aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"]);

    const { generateStaticParams } = await import("src/app/playlist/[id]/page");

    await expect(generateStaticParams()).resolves.toEqual([
      { id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" },
    ]);
    expect(
      publicPlaylistServer.getPublicPlaylistIdsForStaticGeneration,
    ).toHaveBeenCalledWith(
      publicPlaylistServer.PUBLIC_PLAYLIST_BUILD_PRERENDER_LIMIT,
    );
  });
});
