import { beforeEach, describe, expect, it } from "@jest/globals";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { LOGIN_DEMO_PUBLIC_PLAYLIST_ID } from "src/constants/publicPlaylist.constants";
import {
  buildE2eDemoPublicPlaylistResponse,
  buildE2eDemoPublicPlaylistResponseWithDistinctRowUploads,
  buildE2eDemoPublicPlaylistResponseWithDistinctUploads,
  buildE2eDemoPublicPlaylistResponseWithoutDisplayArt,
  resetE2eDemoPublicPlaylistEngagement,
} from "src/tests/msw/handlers/publicPlaylist";

describe("buildE2eDemoPublicPlaylistResponse", () => {
  beforeEach(() => {
    resetE2eDemoPublicPlaylistEngagement();
  });

  it("returns playable demo tracks with YouTube ids for public playlist E2E", () => {
    const payload = buildE2eDemoPublicPlaylistResponse();

    expect(payload.playlist.id).toBe(LOGIN_DEMO_PUBLIC_PLAYLIST_ID);
    expect(payload.tracks).toHaveLength(3);
    expect(payload.tracks.every((track) => track.youtube_id?.trim())).toBe(
      true,
    );
    expect(payload.releases).toHaveLength(3);
    expect(payload.shareStats).toEqual({
      publicViewCount: 0,
      publicPlayCount: 0,
    });
  });

  it("gives the second demo playlist row a different upload from the first", () => {
    const payload = buildE2eDemoPublicPlaylistResponseWithDistinctRowUploads();

    expect(payload.tracks[0]?.youtube_id).toBe(E2E_EMBED_MOCK_VIDEO_IDS.normal);
    expect(payload.tracks[1]?.youtube_id).toBe(
      E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    );
    expect(payload.tracks[1]?.youtube_id).not.toBe(
      payload.tracks[0]?.youtube_id,
    );
  });

  it("buildE2eDemoPublicPlaylistResponseWithDistinctUploads gives later rows a different upload", () => {
    const payload = buildE2eDemoPublicPlaylistResponseWithDistinctUploads();

    expect(payload.tracks[0]?.youtube_id).toBe(E2E_EMBED_MOCK_VIDEO_IDS.normal);
    expect(payload.tracks[1]?.youtube_id).toBe(
      E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    );
    expect(payload.tracks[2]?.youtube_id).toBe(
      E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    );
  });

  it("buildE2eDemoPublicPlaylistResponseWithoutDisplayArt strips release thumbs for batch hydrate E2E", () => {
    const payload = buildE2eDemoPublicPlaylistResponseWithoutDisplayArt();

    expect(payload.releases).toHaveLength(3);
    expect(
      payload.releases.every(
        (release) =>
          !(
            (release.basic_information.thumb?.trim() ?? "") ||
            (release.basic_information.cover_image?.trim() ?? "")
          ),
      ),
    ).toBe(true);
    expect(payload.mosaicThumbUrls).toEqual([]);
  });
});
