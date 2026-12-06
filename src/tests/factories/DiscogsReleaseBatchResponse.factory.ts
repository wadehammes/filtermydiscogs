import { BaseFactory } from "src/tests/factories/BaseFactory";
import { discogsReleaseJsonFactory } from "src/tests/factories/DiscogsReleaseJson.factory";
import type { DiscogsReleaseDetail } from "src/types/discogs-release-detail.types";

export type DiscogsReleaseBatchResponse = {
  releases: Record<string, DiscogsReleaseDetail>;
};

type DiscogsReleaseBatchResponseFactoryOptions = Record<string, never>;

class DiscogsReleaseBatchResponseFactory extends BaseFactory<
  DiscogsReleaseBatchResponse,
  DiscogsReleaseBatchResponseFactoryOptions
> {
  build(): DiscogsReleaseBatchResponse {
    return this.forReleaseIds(["42"]);
  }

  forReleaseIds(
    ids: string[],
    attributes: Partial<DiscogsReleaseBatchResponse> = {},
  ): DiscogsReleaseBatchResponse {
    const releases: Record<string, DiscogsReleaseDetail> = {};
    for (const id of ids) {
      releases[id] = discogsReleaseJsonFactory.withTracklistAndVideos({
        id: Number(id),
      });
    }
    return {
      releases,
      ...attributes,
    };
  }
}

export const discogsReleaseBatchResponseFactory =
  new DiscogsReleaseBatchResponseFactory();
