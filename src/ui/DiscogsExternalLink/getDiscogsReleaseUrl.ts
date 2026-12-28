import type { DiscogsRelease } from "src/types";
import { getResourceUrl } from "src/utils/helpers";

export const getDiscogsReleaseUrl = (
  release: DiscogsRelease,
): string | null => {
  return getResourceUrl({
    resourceUrl: release.basic_information.resource_url,
    type: "release",
    id: release.basic_information.id,
  });
};
