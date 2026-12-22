import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";

const E2E_PUBLIC_RELEASE_ID_ONE = 900_001;
const E2E_PUBLIC_RELEASE_ID_TWO = 900_002;
const E2E_PUBLIC_RELEASE_ID_THREE = 900_003;
const E2E_PUBLIC_ALBUM_ONE = "E2E Album One";
const E2E_PUBLIC_ALBUM_TWO = "E2E Album Two";
const E2E_PUBLIC_ALBUM_THREE = "E2E Album Three";

const e2ePublicTrackTitle = (albumTitle: string, track: "A" | "B") =>
  `${albumTitle} (E2E Track ${track})`;

const buildE2ePublicReleaseDetail = (
  id: number,
  title: string,
): DiscogsReleaseDetail => {
  const trackTitleA = e2ePublicTrackTitle(title, "A");
  const trackTitleB = e2ePublicTrackTitle(title, "B");

  return {
    id,
    uri: `https://www.discogs.com/release/${id}`,
    title,
    artists: [{ name: "Test Artist" }],
    tracklist: [
      {
        position: "A",
        title: trackTitleA,
        duration: "3:32",
      },
      {
        position: "B",
        title: trackTitleB,
        duration: "4:10",
      },
    ],
    videos: [
      {
        uri: `https://www.youtube.com/watch?v=${E2E_EMBED_MOCK_VIDEO_IDS.normal}`,
        title: trackTitleA,
        description: trackTitleA,
        duration: 212,
        embed: true,
      },
      {
        uri: `https://www.youtube.com/watch?v=${E2E_EMBED_MOCK_VIDEO_IDS.normalAlt}`,
        title: trackTitleB,
        description: trackTitleB,
        duration: 250,
        embed: true,
      },
    ],
  };
};

const E2E_PUBLIC_RELEASE_DETAIL_BY_ID = new Map<string, DiscogsReleaseDetail>([
  [
    String(E2E_PUBLIC_RELEASE_ID_ONE),
    buildE2ePublicReleaseDetail(
      E2E_PUBLIC_RELEASE_ID_ONE,
      E2E_PUBLIC_ALBUM_ONE,
    ),
  ],
  [
    String(E2E_PUBLIC_RELEASE_ID_TWO),
    buildE2ePublicReleaseDetail(
      E2E_PUBLIC_RELEASE_ID_TWO,
      E2E_PUBLIC_ALBUM_TWO,
    ),
  ],
  [
    String(E2E_PUBLIC_RELEASE_ID_THREE),
    buildE2ePublicReleaseDetail(
      E2E_PUBLIC_RELEASE_ID_THREE,
      E2E_PUBLIC_ALBUM_THREE,
    ),
  ],
]);

export const getE2ePublicReleaseDetailById = (
  releaseId: string,
): DiscogsReleaseDetail | null =>
  E2E_PUBLIC_RELEASE_DETAIL_BY_ID.get(releaseId) ?? null;
