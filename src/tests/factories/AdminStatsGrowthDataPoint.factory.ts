import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { AdminStatsGrowthDataPoint } from "src/types/dashboard.types";
import type { KeysMatch } from "src/types/KeysMatch";

type AdminStatsGrowthDataPointFactoryOptions = Record<string, never>;

class AdminStatsGrowthDataPointFactory extends BaseFactory<
  AdminStatsGrowthDataPoint,
  AdminStatsGrowthDataPointFactoryOptions
> {
  build(
    attributes?: Partial<AdminStatsGrowthDataPoint>,
    _options?: AdminStatsGrowthDataPointFactoryOptions,
  ): AdminStatsGrowthDataPoint {
    const instance = {
      month: `${faker.date.past().getFullYear()}-${String(faker.number.int({ min: 1, max: 12 })).padStart(2, "0")}`,
      count: faker.number.int({ min: 0, max: 500 }),
    } satisfies AdminStatsGrowthDataPoint;

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      AdminStatsGrowthDataPoint,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const adminStatsGrowthDataPointFactory =
  new AdminStatsGrowthDataPointFactory();
