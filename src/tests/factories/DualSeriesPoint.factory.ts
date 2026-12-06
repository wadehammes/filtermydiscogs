import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";
import type { DualSeriesPoint } from "src/utils/tagGrowthTracker";

type DualSeriesPointFactoryOptions = Record<string, never>;

class DualSeriesPointFactory extends BaseFactory<
  DualSeriesPoint,
  DualSeriesPointFactoryOptions
> {
  build(
    attributes?: Partial<DualSeriesPoint>,
    _options?: DualSeriesPointFactoryOptions,
  ): DualSeriesPoint {
    const instance = {
      date: `${faker.date.past().getFullYear()}-${String(faker.number.int({ min: 1, max: 12 })).padStart(2, "0")}`,
      primaryValue: faker.number.int({ min: 0, max: 50 }),
      secondaryValue: faker.number.int({ min: 0, max: 100 }),
    } satisfies DualSeriesPoint;

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      DualSeriesPoint,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  tanstackComparativeSeries(): DualSeriesPoint[] {
    return [
      this.build({ date: "2024-01", primaryValue: 2, secondaryValue: 5 }),
      this.build({ date: "2024-02", primaryValue: 4, secondaryValue: 8 }),
    ];
  }
}

export const dualSeriesPointFactory = new DualSeriesPointFactory();
