import { isE2eMockYoutubeEmbedEnabled } from "src/constants/e2ePlayback.constants";
import { LOGIN_DEMO_PUBLIC_CRATE_PATH } from "src/constants/publicCrate.constants";
import {
  HOME_SAMPLE_PUBLIC_PLAYLIST_PATH,
  LOGIN_DEMO_PUBLIC_PLAYLIST_PATH,
} from "src/constants/publicPlaylist.constants";
import {
  listCanonicalOwnerPublicCrateSeedIds,
  listCanonicalOwnerPublicPlaylistSeedIds,
} from "src/lib/public-share-canonical-owner.server";

export type PublicShareMarketingPaths = {
  publicSamplePlaylistPath: string;
  publicSampleCratePath?: string;
};

export const resolvePublicShareMarketingPaths =
  async (): Promise<PublicShareMarketingPaths> => {
    if (isE2eMockYoutubeEmbedEnabled()) {
      return {
        publicSamplePlaylistPath: LOGIN_DEMO_PUBLIC_PLAYLIST_PATH,
        publicSampleCratePath: LOGIN_DEMO_PUBLIC_CRATE_PATH,
      };
    }

    const [crateIds, playlistIds] = await Promise.all([
      listCanonicalOwnerPublicCrateSeedIds(),
      listCanonicalOwnerPublicPlaylistSeedIds(),
    ]);

    const crateId = crateIds[0];
    const playlistId = playlistIds[0];

    return {
      publicSamplePlaylistPath: playlistId
        ? `/playlist/${playlistId}`
        : HOME_SAMPLE_PUBLIC_PLAYLIST_PATH,
      ...(crateId ? { publicSampleCratePath: `/crate/${crateId}` } : {}),
    };
  };
