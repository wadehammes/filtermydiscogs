import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import React from "react";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_ID } from "src/constants/publicPlaylist.constants";
import { publicPlaylistResponseFactory } from "src/tests/factories/PublicPlaylistResponse.factory";
import type { PublicPlaylistResponse } from "src/types/playlist.types";

jest.mock("next/navigation", () => ({
  notFound: jest.fn(() => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));

jest.mock("src/components/Page/PageFooter.server", () => ({
  PageFooter: () => null,
}));

jest.mock("src/components/PublicAuthLayout/PublicAuthLayout.component", () => ({
  PublicAuthLayout: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock("src/components/PublicPlaylist/PublicPlaylist.component", () => ({
  PublicPlaylistPage: jest.fn(() => null),
}));

jest.mock("src/components/StructuredData/JsonLdScript.server", () => ({
  JsonLdScript: () => null,
}));

jest.mock("src/lib/public-share-e2e.server", () => ({
  getE2eDemoPublicShareMetadataResolved: jest.fn(),
}));

jest.mock("src/lib/public-share-metadata.server", () => ({
  buildPublicSharePageMetadata: jest.fn(() => ({ title: "Playlist" })),
}));

jest.mock("src/utils/structuredData/buildPublicPlaylistJsonLd", () => ({
  buildPublicPlaylistJsonLd: jest.fn(() => ({})),
}));

jest.mock("src/lib/public-playlist.server", () => ({
  getPublicPlaylistForPage: jest.fn(),
  getPublicPlaylistIdsForStaticGeneration: jest.fn(),
  getPublicPlaylistMetadataForPage: jest.fn(),
  PUBLIC_PLAYLIST_BUILD_PRERENDER_LIMIT: 7,
}));

type PublicPlaylistServerModule =
  typeof import("src/lib/public-playlist.server");
type PublicShareE2eModule = typeof import("src/lib/public-share-e2e.server");
type BuildPublicPlaylistJsonLdModule =
  typeof import("src/utils/structuredData/buildPublicPlaylistJsonLd");
type PublicPlaylistPageComponentProps = {
  playlistId: string;
  initialPublicPlaylist?: unknown;
  seoSummary?: unknown;
};

const findRouteChildWithProp = (
  node: React.ReactNode,
  prop: string,
): React.ReactElement<{ children: React.ReactElement }> | undefined => {
  for (const child of React.Children.toArray(node)) {
    if (!React.isValidElement(child)) {
      continue;
    }

    const props = child.props as Record<string, unknown>;

    if (prop in props) {
      return child as React.ReactElement<{ children: React.ReactElement }>;
    }

    const nested = findRouteChildWithProp(
      props.children as React.ReactNode | undefined,
      prop,
    );

    if (nested !== undefined) {
      return nested;
    }
  }

  return undefined;
};

const publicPlaylistPagePropsFromRoute = (
  view: React.ReactElement<{ children?: React.ReactNode }>,
): PublicPlaylistPageComponentProps => {
  const layout = findRouteChildWithProp(view, "omitMainLandmark");

  if (layout === undefined) {
    throw new Error("Expected PublicAuthLayout in playlist route tree");
  }

  return layout.props.children.props as PublicPlaylistPageComponentProps;
};

describe("PublicPlaylistPage route", () => {
  let generateMetadata: typeof import("src/app/playlist/[id]/page").generateMetadata;
  let PublicPlaylistRoute: typeof import("src/app/playlist/[id]/page").default;
  let playlistServer: PublicPlaylistServerModule;
  let publicShareE2e: PublicShareE2eModule;

  beforeEach(async () => {
    jest.clearAllMocks();

    playlistServer = jest.requireMock("src/lib/public-playlist.server");
    publicShareE2e = jest.requireMock("src/lib/public-share-e2e.server");

    jest
      .mocked(publicShareE2e.getE2eDemoPublicShareMetadataResolved)
      .mockReturnValue(null);

    ({ generateMetadata, default: PublicPlaylistRoute } = await import(
      "src/app/playlist/[id]/page"
    ));
  });

  it("loads public playlist ids for static generation", async () => {
    jest
      .mocked(playlistServer.getPublicPlaylistIdsForStaticGeneration)
      .mockResolvedValue(["22222222-3333-4444-5555-666666666666"]);

    const { generateStaticParams } = await import("src/app/playlist/[id]/page");

    await expect(generateStaticParams()).resolves.toEqual([
      { id: "22222222-3333-4444-5555-666666666666" },
    ]);
    expect(
      playlistServer.getPublicPlaylistIdsForStaticGeneration,
    ).toHaveBeenCalledWith(
      playlistServer.PUBLIC_PLAYLIST_BUILD_PRERENDER_LIMIT,
    );
  });

  it("builds share metadata from the server playlist payload when available", async () => {
    const playlistId = "22222222-3333-4444-5555-666666666666";
    const payload = publicPlaylistResponseFactory.build({
      playlist: {
        id: playlistId,
        name: "Weekend playlist",
        username: "host",
        publicDescription: "Curated",
      } as PublicPlaylistResponse["playlist"],
    });
    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockResolvedValue(payload);
    const { buildPublicSharePageMetadata } = jest.requireMock<
      typeof import("src/lib/public-share-metadata.server")
    >("src/lib/public-share-metadata.server");

    await generateMetadata({ params: Promise.resolve({ id: playlistId }) });

    expect(buildPublicSharePageMetadata).toHaveBeenCalledWith({
      kind: "playlist",
      id: playlistId,
      resolved: expect.objectContaining({
        name: "Weekend playlist",
        username: "host",
        itemCount: payload.tracks.length,
        publicDescription: "Curated",
      }),
    });
  });

  it("returns unavailable metadata when share data cannot resolve for a non-demo playlist", async () => {
    const playlistId = "99999999-9999-9999-9999-999999999999";
    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockResolvedValue(null);
    jest
      .mocked(playlistServer.getPublicPlaylistMetadataForPage)
      .mockResolvedValue(null);

    const metadata = await generateMetadata({
      params: Promise.resolve({ id: playlistId }),
    });

    expect(metadata.title).toContain("Public playlist unavailable");
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("passes server-loaded playlist data into the client page", async () => {
    const playlistId = "22222222-3333-4444-5555-666666666666";
    const initialPublicPlaylist = publicPlaylistResponseFactory.build({
      playlist: {
        id: playlistId,
        name: "Weekend playlist",
        username: "host",
      } as PublicPlaylistResponse["playlist"],
    });

    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockResolvedValue(initialPublicPlaylist);

    const buildPublicPlaylistJsonLd =
      jest.requireMock<BuildPublicPlaylistJsonLdModule>(
        "src/utils/structuredData/buildPublicPlaylistJsonLd",
      ).buildPublicPlaylistJsonLd;

    const view = (await PublicPlaylistRoute({
      params: Promise.resolve({ id: playlistId }),
    })) as React.ReactElement<{ children?: React.ReactNode }>;

    const clientProps = publicPlaylistPagePropsFromRoute(view);

    expect(playlistServer.getPublicPlaylistForPage).toHaveBeenCalledWith(
      playlistId,
    );
    expect(buildPublicPlaylistJsonLd).toHaveBeenCalledWith(
      playlistId,
      initialPublicPlaylist,
      expect.objectContaining({
        facetKeywords: expect.any(Array),
        playlistDescription: expect.any(String),
      }),
    );
    expect(clientProps.playlistId).toBe(playlistId);
    expect(clientProps.initialPublicPlaylist).toBe(initialPublicPlaylist);
    expect(clientProps.seoSummary).toEqual(
      expect.objectContaining({
        facetKeywords: expect.any(Array),
        intro: expect.any(String),
      }),
    );
  });

  it("skips server payload load for the login demo playlist", async () => {
    jest
      .mocked(publicShareE2e.getE2eDemoPublicShareMetadataResolved)
      .mockImplementation((kind, id) =>
        kind === "playlist" && id === LOGIN_DEMO_PUBLIC_PLAYLIST_ID
          ? { name: "Demo", username: "demo", itemCount: 1 }
          : null,
      );
    const view = (await PublicPlaylistRoute({
      params: Promise.resolve({ id: LOGIN_DEMO_PUBLIC_PLAYLIST_ID }),
    })) as React.ReactElement<{ children?: React.ReactNode }>;

    expect(playlistServer.getPublicPlaylistForPage).not.toHaveBeenCalled();

    const clientProps = publicPlaylistPagePropsFromRoute(view);
    expect(clientProps.playlistId).toBe(LOGIN_DEMO_PUBLIC_PLAYLIST_ID);
    expect(clientProps.initialPublicPlaylist).toBeUndefined();
  });

  it("calls notFound when the server payload loader returns null", async () => {
    const playlistId = "22222222-3333-4444-5555-666666666666";
    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockResolvedValue(null);

    await expect(
      PublicPlaylistRoute({ params: Promise.resolve({ id: playlistId }) }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("renders the metadata_only branch without initialPublicPlaylist or seoSummary", async () => {
    const playlistId = "11111111-2222-3333-4444-555555555555";
    jest
      .mocked(playlistServer.getPublicPlaylistForPage)
      .mockRejectedValue(new Error("database unavailable"));
    jest
      .mocked(playlistServer.getPublicPlaylistMetadataForPage)
      .mockResolvedValue({
        playlist: {
          name: "Fallback",
          username: "host",
          publicDescription: null,
        },
        trackCount: 2,
      });

    const buildPublicPlaylistJsonLd =
      jest.requireMock<BuildPublicPlaylistJsonLdModule>(
        "src/utils/structuredData/buildPublicPlaylistJsonLd",
      ).buildPublicPlaylistJsonLd;

    const view = (await PublicPlaylistRoute({
      params: Promise.resolve({ id: playlistId }),
    })) as React.ReactElement<{ children?: React.ReactNode }>;

    const clientProps = publicPlaylistPagePropsFromRoute(view);

    expect(buildPublicPlaylistJsonLd).not.toHaveBeenCalled();
    expect(clientProps.playlistId).toBe(playlistId);
    expect(clientProps.initialPublicPlaylist).toBeUndefined();
    expect(clientProps.seoSummary).toBeUndefined();
  });
});
