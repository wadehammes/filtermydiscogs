import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { GrowthDataPoint } from "src/types/dashboard.types";
import type { KeysMatch } from "src/types/KeysMatch";

type GrowthDataPointFactoryOptions = Record<string, never>;

class GrowthDataPointFactory extends BaseFactory<
  GrowthDataPoint,
  GrowthDataPointFactoryOptions
> {
  build(
    attributes?: Partial<GrowthDataPoint>,
    _options?: GrowthDataPointFactoryOptions,
  ): GrowthDataPoint {
    const count = faker.number.int({ min: 0, max: 20 });
    const cumulative =
      attributes?.cumulative ?? count + faker.number.int({ min: 0, max: 200 });

    const instance = {
      date: `${faker.date.past().getFullYear()}-${String(faker.number.int({ min: 1, max: 12 })).padStart(2, "0")}`,
      count,
      cumulative,
    } satisfies GrowthDataPoint;

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      GrowthDataPoint,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  tanstackCollectionGrowthSeries(): GrowthDataPoint[] {
    return [
      this.build({ date: "2024-01", count: 2, cumulative: 2 }),
      this.build({ date: "2024-02", count: 3, cumulative: 5 }),
      this.build({ date: "2024-03", count: 1, cumulative: 6 }),
      this.build({ date: "2024-04", count: 4, cumulative: 10 }),
      this.build({ date: "2024-05", count: 2, cumulative: 12 }),
      this.build({ date: "2024-06", count: 5, cumulative: 17 }),
    ];
  }
}

export const growthDataPointFactory = new GrowthDataPointFactory();
