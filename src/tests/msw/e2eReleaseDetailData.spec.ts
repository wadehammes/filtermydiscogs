import { describe, expect, it } from "@jest/globals";
import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import {
  buildE2eReleaseDetailByDiscogsId,
  buildE2eReleaseDetailWithYoutubeVideoId,
  E2E_RELEASE_TRACK_B_POSITION,
  E2E_RELEASE_TRACK_POSITION,
} from "src/tests/msw/e2eReleaseDetailData";
import {
  E2E_ALBUM_ONE,
  E2E_DISCOGS_RELEASE_ID_ONE,
  E2E_DISCOGS_RELEASE_ID_THREE,
  E2E_DISCOGS_RELEASE_ID_TWO,
} from "src/tests/msw/e2eSession.constants";
import { parseYoutubeVideoId } from "src/utils/releasePlayback";

describe("e2eReleaseDetailData", () => {
  it("buildE2eReleaseDetailByDiscogsId seeds two playable tracks with distinct uploads on each collection album", () => {
    const details = buildE2eReleaseDetailByDiscogsId();

    for (const releaseId of [
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_DISCOGS_RELEASE_ID_TWO,
      E2E_DISCOGS_RELEASE_ID_THREE,
    ]) {
      const detail = details.get(String(releaseId));

      expect(detail?.tracklist?.map((track) => track.position)).toEqual([
        E2E_RELEASE_TRACK_POSITION,
        E2E_RELEASE_TRACK_B_POSITION,
      ]);
      expect(
        detail?.videos?.map((video) => parseYoutubeVideoId(video.uri)),
      ).toEqual([
        E2E_EMBED_MOCK_VIDEO_IDS.normal,
        E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
      ]);
    }
  });

  it("buildE2eReleaseDetailWithYoutubeVideoId keeps both album tracks and stubs track A without dropping track B", () => {
    const detail = buildE2eReleaseDetailWithYoutubeVideoId(
      E2E_DISCOGS_RELEASE_ID_ONE,
      E2E_ALBUM_ONE,
      E2E_EMBED_MOCK_VIDEO_IDS.silent,
    );

    expect(detail.tracklist?.map((track) => track.position)).toEqual([
      E2E_RELEASE_TRACK_POSITION,
      E2E_RELEASE_TRACK_B_POSITION,
    ]);
    expect(
      detail.videos?.map((video) => parseYoutubeVideoId(video.uri)),
    ).toEqual([
      E2E_EMBED_MOCK_VIDEO_IDS.silent,
      E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
    ]);
  });
});
