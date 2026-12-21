import { BaseFactory } from "src/tests/factories/BaseFactory";
import { crateWithReleasesResponseFactory } from "src/tests/factories/CrateWithReleasesResponse.factory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { Crate, PaginationInfo } from "src/types/crate.types";
import type { DiscogsRelease } from "src/types/discogs-release.types";
import type { KeysMatch } from "src/types/KeysMatch";

export type PublicCrateFlatApiResponse = {
  crate: Crate;
  releases: DiscogsRelease[];
  pagination?: PaginationInfo;
};

type PublicCrateFlatApiResponseFactoryOptions = Record<string, never>;

class PublicCrateFlatApiResponseFactory extends BaseFactory<
  PublicCrateFlatApiResponse,
  PublicCrateFlatApiResponseFactoryOptions
> {
  build(
    attributes?: Partial<PublicCrateFlatApiResponse>,
    _options?: PublicCrateFlatApiResponseFactoryOptions,
  ): PublicCrateFlatApiResponse {
    const detail = crateWithReleasesResponseFactory.build();
    const instance: PublicCrateFlatApiResponse = {
      crate: detail.crate,
      releases: [releaseFactory.build()],
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PublicCrateFlatApiResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  withPagination(
    attributes: Partial<PublicCrateFlatApiResponse> = {},
  ): PublicCrateFlatApiResponse {
    const pagination: PaginationInfo = {
      page: 1,
      pageSize: 50,
      total: 75,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false,
      ...(attributes.pagination ?? {}),
    };

    return this.build({
      ...attributes,
      pagination,
    });
  }
}

export const publicCrateFlatApiResponseFactory =
  new PublicCrateFlatApiResponseFactory();
