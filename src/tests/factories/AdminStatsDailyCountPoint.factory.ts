import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { AdminStatsDailyCountPoint } from "src/types/dashboard.types";
import type { KeysMatch } from "src/types/KeysMatch";

type AdminStatsDailyCountPointFactoryOptions = Record<string, never>;

class AdminStatsDailyCountPointFactory extends BaseFactory<
  AdminStatsDailyCountPoint,
  AdminStatsDailyCountPointFactoryOptions
> {
  build(
    attributes?: Partial<AdminStatsDailyCountPoint>,
    _options?: AdminStatsDailyCountPointFactoryOptions,
  ): AdminStatsDailyCountPoint {
    const instance = {
      date: faker.date.recent().toISOString().slice(0, 10),
      count: faker.number.int({ min: 0, max: 100 }),
    } satisfies AdminStatsDailyCountPoint;

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      AdminStatsDailyCountPoint,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  tanstackSignupsSeries(): AdminStatsDailyCountPoint[] {
    return [
      this.build({ date: "2024-01-01", count: 3 }),
      this.build({ date: "2024-01-02", count: 1 }),
    ];
  }
}

export const adminStatsDailyCountPointFactory =
  new AdminStatsDailyCountPointFactory();
