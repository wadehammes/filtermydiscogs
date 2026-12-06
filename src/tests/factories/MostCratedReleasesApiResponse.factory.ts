import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mostCratedReleaseFactory } from "src/tests/factories/MostCratedRelease.factory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { MostCratedRelease } from "src/types/dashboard.types";
import type { KeysMatch } from "src/types/KeysMatch";

export type MostCratedReleasesApiResponse = {
  releases: MostCratedRelease[];
};

type MostCratedReleasesApiResponseFactoryOptions = Record<string, never>;

class MostCratedReleasesApiResponseFactory extends BaseFactory<
  MostCratedReleasesApiResponse,
  MostCratedReleasesApiResponseFactoryOptions
> {
  build(
    attributes?: Partial<MostCratedReleasesApiResponse>,
    _options?: MostCratedReleasesApiResponseFactoryOptions,
  ): MostCratedReleasesApiResponse {
    const instance: MostCratedReleasesApiResponse = {
      releases: [mostCratedReleaseFactory.build()],
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      MostCratedReleasesApiResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const mostCratedReleasesApiResponseFactory =
  new MostCratedReleasesApiResponseFactory();
