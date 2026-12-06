import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { DistributionData } from "src/types/dashboard.types";
import type { KeysMatch } from "src/types/KeysMatch";

type DistributionDataFactoryOptions = Record<string, never>;

class DistributionDataFactory extends BaseFactory<
  DistributionData,
  DistributionDataFactoryOptions
> {
  build(
    attributes?: Partial<DistributionData>,
    _options?: DistributionDataFactoryOptions,
  ): DistributionData {
    const count = faker.number.int({ min: 1, max: 100 });
    const label = faker.music.genre();

    const instance = {
      label,
      value: count,
      count,
    } satisfies DistributionData;

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      DistributionData,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const distributionDataFactory = new DistributionDataFactory();
