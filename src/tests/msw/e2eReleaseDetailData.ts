import { E2E_EMBED_MOCK_VIDEO_IDS } from "src/constants/e2eEmbedMock.constants";
import { artistFactory } from "src/tests/factories/Artist.factory";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import { discogsTrackFactory } from "src/tests/factories/DiscogsTrack.factory";
import { discogsVideoFactory } from "src/tests/factories/DiscogsVideo.factory";
import {
  E2E_SIMILAR_MODAL_PEER_COUNT,
  E2E_SIMILAR_MODAL_PEER_DISCOGS_ID_START,
  e2eSimilarModalPeerTitle,
} from "src/tests/msw/e2eCollectionData";
import {
  E2E_ALBUM_ONE,
  E2E_ALBUM_THREE,
  E2E_ALBUM_TWO,
  E2E_DISCOGS_RELEASE_ID_ONE,
  E2E_DISCOGS_RELEASE_ID_THREE,
  E2E_DISCOGS_RELEASE_ID_TWO,
} from "src/tests/msw/e2eSession.constants";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";
import { formatTrackPositionTitle } from "src/utils/userTrack";

export const E2E_RELEASE_TRACK_POSITION = "A";

const e2eTrackTitle = (albumTitle: string) => `${albumTitle} (E2E Track A)`;

export const e2eTrackRowTitle = (albumTitle: string) =>
  formatTrackPositionTitle(
    E2E_RELEASE_TRACK_POSITION,
    e2eTrackTitle(albumTitle),
  );

export const e2eTrackPlayButtonLabel = (albumTitle: string) =>
  `${E2E_RELEASE_TRACK_POSITION} ${e2eTrackTitle(albumTitle)}`;

const E2E_RELEASE_TRACK_B_POSITION = "B";

export const e2eTrackTitleB = (albumTitle: string) =>
  `${albumTitle} (E2E Track B)`;

export const e2eTrackRowTitleB = (albumTitle: string) =>
  formatTrackPositionTitle(
    E2E_RELEASE_TRACK_B_POSITION,
    e2eTrackTitleB(albumTitle),
  );

function buildE2eReleaseDetail(
  id: number,
  title: string,
  youtubeVideoId: string = E2E_EMBED_MOCK_VIDEO_IDS.normal,
): DiscogsReleaseDetail {
  const trackTitle = e2eTrackTitle(title);

  return discogsReleaseJsonFactory.withTracklistAndVideos({
    id,
    title,
    artists: [artistFactory.build({ name: "Test Artist" })],
    tracklist: [
      discogsTrackFactory.build({
        position: "A",
        title: trackTitle,
        duration: "3:32",
        type_: "track",
      }),
    ],
    videos: [
      discogsVideoFactory.youtube({
        description: trackTitle,
        duration: 212,
        title: trackTitle,
        uri: `https://www.youtube.com/watch?v=${youtubeVideoId}`,
      }),
    ],
  });
}

export function buildE2eReleaseDetailWithYoutubeVideoId(
  id: number,
  title: string,
  youtubeVideoId: string,
): DiscogsReleaseDetail {
  return buildE2eReleaseDetail(id, title, youtubeVideoId);
}

export const buildE2eAlbumOneDualTrackDistinctVideosReleaseDetail = ({
  trackAYoutubeVideoId = E2E_EMBED_MOCK_VIDEO_IDS.normal,
  trackBYoutubeVideoId = E2E_EMBED_MOCK_VIDEO_IDS.normalAlt,
}: {
  trackAYoutubeVideoId?: string;
  trackBYoutubeVideoId?: string;
} = {}): DiscogsReleaseDetail => {
  const title = E2E_ALBUM_ONE;
  const trackTitleA = e2eTrackTitle(title);
  const trackTitleB = e2eTrackTitleB(title);

  return discogsReleaseJsonFactory.withTracklistAndVideos({
    id: E2E_DISCOGS_RELEASE_ID_ONE,
    title,
    artists: [artistFactory.build({ name: "Test Artist" })],
    tracklist: [
      discogsTrackFactory.build({
        position: "A",
        title: trackTitleA,
        duration: "3:32",
        type_: "track",
      }),
      discogsTrackFactory.build({
        position: "B",
        title: trackTitleB,
        duration: "4:10",
        type_: "track",
      }),
    ],
    videos: [
      discogsVideoFactory.youtube({
        description: trackTitleA,
        duration: 212,
        title: trackTitleA,
        uri: `https://www.youtube.com/watch?v=${trackAYoutubeVideoId}`,
      }),
      discogsVideoFactory.youtube({
        description: trackTitleB,
        duration: 250,
        title: trackTitleB,
        uri: `https://www.youtube.com/watch?v=${trackBYoutubeVideoId}`,
      }),
    ],
  });
};

export const buildE2eReleaseDetailByDiscogsId = (): Map<
  string,
  DiscogsReleaseDetail
> =>
  new Map([
    [
      String(E2E_DISCOGS_RELEASE_ID_ONE),
      buildE2eReleaseDetail(E2E_DISCOGS_RELEASE_ID_ONE, E2E_ALBUM_ONE),
    ],
    [
      String(E2E_DISCOGS_RELEASE_ID_TWO),
      buildE2eReleaseDetail(E2E_DISCOGS_RELEASE_ID_TWO, E2E_ALBUM_TWO),
    ],
    [
      String(E2E_DISCOGS_RELEASE_ID_THREE),
      buildE2eReleaseDetail(E2E_DISCOGS_RELEASE_ID_THREE, E2E_ALBUM_THREE),
    ],
  ]);

export const buildE2eReleaseDetailMapWithSimilarModalPeers = (): Map<
  string,
  DiscogsReleaseDetail
> => {
  const releaseDetails = buildE2eReleaseDetailByDiscogsId();

  for (let index = 0; index < E2E_SIMILAR_MODAL_PEER_COUNT; index += 1) {
    const releaseId = E2E_SIMILAR_MODAL_PEER_DISCOGS_ID_START + index;
    const title = e2eSimilarModalPeerTitle(index);

    releaseDetails.set(
      String(releaseId),
      buildE2eReleaseDetailWithYoutubeVideoId(
        releaseId,
        title,
        E2E_EMBED_MOCK_VIDEO_IDS.normal,
      ),
    );
  }

  return releaseDetails;
};

export { e2eTrackTitle };
