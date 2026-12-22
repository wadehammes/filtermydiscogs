import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import userEvent from "@testing-library/user-event";
import {
  mockPrivatePlaylistApi,
  mockPublicPlaylistApi,
  PublicPlaylistPageObject,
} from "src/components/PublicPlaylist/PublicPlaylist.po";
import {
  NOW_PLAYING_REGION_LABEL,
  PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL,
  PUBLIC_SHARED_PLAYLIST_MAIN_LABEL,
} from "src/constants/accessibilityLabels.constants";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_PATH } from "src/constants/publicPlaylist.constants";
import {
  publicShareUnavailableHeading,
  publicShareUnavailableLoginFeature,
} from "src/constants/publicShareUnavailable.constants";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import { publicPlaylistInfoFactory } from "src/tests/factories/PublicPlaylistInfo.factory";
import { publicPlaylistResponseFactory } from "src/tests/factories/PublicPlaylistResponse.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import {
  buildPublicPlaylistSeoSummary,
  discogsReleasesForPublicPlaylistSeo,
} from "src/utils/buildPublicPlaylistFacetSummary";
import { PLAYLIST_HERO_MOSAIC_MAX_TILES } from "src/utils/playlistMosaic";
import { screen, waitFor } from "test-utils";

describe("PublicPlaylistClient", () => {
  let po: PublicPlaylistPageObject;

  beforeEach(() => {
    jest.clearAllMocks();
    po = new PublicPlaylistPageObject();
  });

  afterEach(() => {
    mockPublicPlaylistApi.mockReset();
  });

  it("labels the public shared playlist main landmark for screen readers", async () => {
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.forDemoPage({
        id: po.playlistId,
        name: "Landmark list",
      }),
    });

    po.mockPublicPlaylistResponse(payload);
    po.renderPublicPlaylistPage();

    expect(
      screen.getByRole("main", { name: PUBLIC_SHARED_PLAYLIST_MAIN_LABEL }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Landmark list" }),
    ).toBeInTheDocument();
  });

  it("when initialPublicPlaylist is provided, renders from SSR and hydrates from the public API once", async () => {
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.forDemoPage({
        id: po.playlistId,
        name: "Server playlist",
      }),
    });

    po.mockPublicPlaylistResponse(payload);
    po.renderPublicPlaylistClientWithPlaybackShell({
      initialPublicPlaylist: payload,
    });

    expect(
      await screen.findByRole("heading", { name: "Server playlist" }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(mockPublicPlaylistApi).toHaveBeenCalledTimes(1);
    });
    expect(mockPublicPlaylistApi).toHaveBeenCalledWith(po.playlistId);
    expect(mockPrivatePlaylistApi).not.toHaveBeenCalled();
  });

  it("loads a public playlist via the public API without the private playlist route", async () => {
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.forDemoPage({
        id: po.playlistId,
        name: "Weekend rotation",
        publicDescription: "Sunday morning picks from my collection.",
      }),
    });

    po.mockPublicPlaylistResponse(payload);
    po.renderPublicPlaylistClientWithPlaybackShell();

    await waitFor(() => {
      expect(mockPublicPlaylistApi).toHaveBeenCalledWith(po.playlistId);
    });

    expect(
      await screen.findByRole("heading", { name: "Weekend rotation" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/2 tracks/)).toBeInTheDocument();
    expect(mockPrivatePlaylistApi).not.toHaveBeenCalled();
    expect(
      screen.getByText("Sunday morning picks from my collection."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Learn more" })).toHaveAttribute(
      "href",
      "/about",
    );
    expect(
      screen.queryByText(/without signing in like this one/i),
    ).not.toBeInTheDocument();
  });

  it("shows Discogs track times on rows and total playlist length in the hero metadata", async () => {
    const openingRelease = releaseFactory.build({
      instance_id: "9001",
      basic_information: {
        ...releaseFactory.build().basic_information,
        id: 249504,
        thumb: "https://i.discogs.com/opening-thumb.jpg",
        cover_image: "https://i.discogs.com/opening-cover.jpg",
      },
    });
    const closingRelease = releaseFactory.build({
      instance_id: "9002",
      basic_information: {
        ...releaseFactory.build().basic_information,
        id: 249505,
        thumb: "https://i.discogs.com/closing-thumb.jpg",
        cover_image: "https://i.discogs.com/closing-cover.jpg",
      },
    });
    const tracks = [
      playlistTrackRowFactory.opening({
        instance_id: "9001",
        track_key: "9001:A",
        track_position: "A",
        discogs_release_id: 249504,
      }),
      playlistTrackRowFactory.opening({
        instance_id: "9002",
        track_key: "9002:B",
        track_position: "B",
        track_title: "Closing",
        discogs_release_id: 249505,
        sort_order: 20,
      }),
    ];
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.forDemoPage({
        id: po.playlistId,
        name: "Timed list",
      }),
      tracks,
      releases: [openingRelease, closingRelease],
      mosaicThumbUrls: [
        openingRelease.basic_information.thumb,
        closingRelease.basic_information.thumb,
      ].filter(Boolean),
    });

    po.mockPublicPlaylistResponse(payload);
    po.renderPublicPlaylistClientWithPlaybackShell();

    expect(await screen.findByText("3:32")).toBeVisible();
    expect(screen.getByText("3:30")).toBeVisible();
    expect(screen.getByText(/2 tracks · 7:02/)).toBeInTheDocument();
  });

  it("renders a cover collage from unique release art in the summary hero", async () => {
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.forDemoPage({
        id: po.playlistId,
        name: "Collage list",
      }),
    });

    po.mockPublicPlaylistResponse(payload);
    po.renderPublicPlaylistClientWithPlaybackShell();

    const mosaic = await screen.findByTestId("fmdCoverArtMosaic");
    expect(mosaic).toHaveAttribute(
      "aria-label",
      "Collage list cover art collage",
    );
    expect(mosaic.querySelectorAll("img")).toHaveLength(
      Math.min(payload.mosaicThumbUrls.length, PLAYLIST_HERO_MOSAIC_MAX_TILES),
    );
  });

  it("limits the summary hero collage to the first four unique releases", async () => {
    const releases = releaseFactory.buildList(5);
    const tracks = releases.map((release, index) =>
      playlistTrackRowFactory.build({
        instance_id: String(release.instance_id),
        track_key: `${release.instance_id}:A1`,
        sort_order: (index + 1) * 10,
      }),
    );
    const payload = publicPlaylistResponseFactory.build({
      tracks,
      releases,
      mosaicThumbUrls: releases
        .map((release) => release.basic_information.thumb)
        .filter(Boolean),
    });

    po.mockPublicPlaylistResponse(payload);
    po.renderPublicPlaylistClientWithPlaybackShell();

    const mosaic = await screen.findByTestId("fmdCoverArtMosaic");
    expect(mosaic.querySelectorAll("img")).toHaveLength(
      PLAYLIST_HERO_MOSAIC_MAX_TILES,
    );
  });

  it("when the listener clicks Play All, reaches playing transport without opening the video panel", async () => {
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.forDemoPage({
        id: po.playlistId,
        name: "Queue me",
      }),
      tracks: publicPlaylistResponseFactory.build().tracks.map((track) => ({
        ...track,
        youtube_id: E2E_EMBED_MOCK_VIDEO_IDS.normal,
      })),
    });

    po.mockPublicPlaylistResponse(payload);
    po.renderPublicPlaylistPage();

    await screen.findByRole("heading", { name: "Queue me" });

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Play All" }));

    await waitFor(() => {
      expect(
        screen.getByRole("region", { name: NOW_PLAYING_REGION_LABEL }),
      ).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
    });

    expect(
      screen.queryByRole("button", { name: "Hide video" }),
    ).not.toBeInTheDocument();
  });

  it("when tracks resolve to facet keywords, renders muted playlist facet copy", async () => {
    const releases = [
      releaseFactory.build({
        basic_information: {
          genres: ["Jazz"],
          styles: ["Modal"],
          artists: [{ name: "Miles Davis" }],
        },
      }),
    ];
    const release = releases[0];

    if (!release) {
      throw new Error("expected release");
    }

    const tracks = [
      playlistTrackRowFactory.build({
        instance_id: String(release.instance_id),
      }),
    ];
    const payload = publicPlaylistResponseFactory.build({
      playlist: publicPlaylistInfoFactory.forDemoPage({
        id: po.playlistId,
        name: "Facet playlist",
      }),
      tracks,
      releases,
    });
    const seoSummary = buildPublicPlaylistSeoSummary({
      totalTrackCount: tracks.length,
      releases: discogsReleasesForPublicPlaylistSeo(tracks, releases),
    });

    po.mockPublicPlaylistResponse(payload);
    po.renderPublicPlaylistClientWithPlaybackShell({
      initialPublicPlaylist: payload,
      seoSummary,
    });

    const facetPanels = await screen.findAllByTestId(
      "fmdPublicPlaylistFacetSeo",
    );

    expect(facetPanels).toHaveLength(2);
    expect(facetPanels[0]).toHaveTextContent(seoSummary.intro);

    if (seoSummary.facetKeywords[0]) {
      expect(
        screen.getAllByText(seoSummary.facetKeywords[0]).length,
      ).toBeGreaterThan(0);
    }
  });

  it("shows a loading state while the public playlist query is pending", () => {
    po.setupPublicPlaylistApiMocks();
    mockPublicPlaylistApi.mockReturnValue(new Promise(() => {}));

    po.renderPublicPlaylistPage();

    expect(
      screen.getByRole("main", {
        name: PUBLIC_SHARED_PLAYLIST_MAIN_LABEL,
      }),
    ).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading playlist...")).toBeInTheDocument();
  });

  it("shows unavailable state when the public playlist API fails", async () => {
    po.setupPublicPlaylistApiMocks();
    mockPublicPlaylistApi.mockReset();
    mockPublicPlaylistApi.mockRejectedValue(
      new Error("Playlist not found or is private"),
    );

    po.renderPublicPlaylistPage();

    expect(
      await screen.findByRole("heading", {
        name: publicShareUnavailableHeading("playlist"),
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("main", {
        name: PUBLIC_PLAYLIST_SHARE_UNAVAILABLE_MAIN_LABEL,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See a public playlist example" }),
    ).toHaveAttribute("href", LOGIN_DEMO_PUBLIC_PLAYLIST_PATH);
    expect(
      screen.getByTestId("fmdPublicShareUnavailableFeatureCard-playlist"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: publicShareUnavailableLoginFeature("playlist").title,
      }),
    ).toBeInTheDocument();
  });
});
