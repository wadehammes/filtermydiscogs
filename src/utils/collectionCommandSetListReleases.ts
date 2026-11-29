import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import type { DiscogsRelease } from "src/types";
import { resolveDiscogsReleaseCatalogId } from "src/utils/collectionCommandSetListReleaseId";
import { getReleaseImageUrl } from "src/utils/helpers";

const SET_LIST_PREVIEW_COVER_PX = 60;

export type CollectionCommandSetListPreviewRow = {
  position: number;
  releaseId: number;
  instanceId?: string;
  artist: string;
  title: string;
  coverImageUrl: string;
  coverImageAlt: string;
  role: string;
  rationale: string;
};

export const resolveCollectionCommandSetListReleases = ({
  setList,
  releases,
}: {
  setList: CollectionCommandSetListRecommendation;
  releases: readonly DiscogsRelease[];
}): DiscogsRelease[] => {
  const releasesById = new Map<number, DiscogsRelease>();

  for (const release of releases) {
    const releaseId = resolveDiscogsReleaseCatalogId(release);
    if (releaseId) {
      releasesById.set(releaseId, release);
    }
  }

  const matched: DiscogsRelease[] = [];
  for (const pick of setList.picks) {
    const release = releasesById.get(pick.releaseId);
    if (release) {
      matched.push(release);
    }
  }

  return matched;
};

const primaryArtistName = (release: DiscogsRelease): string => {
  const artist = release.basic_information.artists[0]?.name?.trim();
  return artist && artist.length > 0 ? artist : "Unknown artist";
};

export const buildCollectionCommandSetListPreviewRows = ({
  setList,
  releases,
}: {
  setList: CollectionCommandSetListRecommendation;
  releases: readonly DiscogsRelease[];
}): CollectionCommandSetListPreviewRow[] => {
  const releasesById = new Map<number, DiscogsRelease>();
  for (const release of releases) {
    const releaseId = resolveDiscogsReleaseCatalogId(release);
    if (releaseId) {
      releasesById.set(releaseId, release);
    }
  }

  return setList.picks.map((pick, index) => {
    const release = releasesById.get(pick.releaseId);
    const title =
      release?.basic_information.title.trim() || `Release ${pick.releaseId}`;
    const coverImageUrl = release
      ? getReleaseImageUrl({
          thumb: release.basic_information.thumb,
          cover_image: release.basic_information.cover_image,
          width: SET_LIST_PREVIEW_COVER_PX,
          height: SET_LIST_PREVIEW_COVER_PX,
          preferCoverImage: true,
        })
      : getReleaseImageUrl({
          width: SET_LIST_PREVIEW_COVER_PX,
          height: SET_LIST_PREVIEW_COVER_PX,
        });

    return {
      position: index + 1,
      releaseId: pick.releaseId,
      ...(release?.instance_id
        ? { instanceId: String(release.instance_id) }
        : {}),
      artist: release ? primaryArtistName(release) : "Unknown artist",
      title,
      coverImageUrl,
      coverImageAlt: title,
      role: pick.role,
      rationale: pick.rationale,
    };
  });
};
