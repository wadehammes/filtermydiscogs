import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";
import { definedProps } from "src/utils/definedProps";
import type { PieDatum } from "src/utils/tanstackCharts";

type PieDatumFactoryOptions = Record<string, never>;

class PieDatumFactory extends BaseFactory<PieDatum, PieDatumFactoryOptions> {
  build(
    attributes?: Partial<PieDatum>,
    _options?: PieDatumFactoryOptions,
  ): PieDatum {
    const count = faker.number.int({ min: 1, max: 100 });

    const instance = {
      label: faker.music.genre(),
      count,
      ...definedProps({
        percentage: faker.helpers.maybe(() =>
          faker.number.float({ min: 0, max: 100, fractionDigits: 1 }),
        ),
      }),
    } satisfies PieDatum;

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<PieDatum, typeof instance> =
      undefined;

    return factoryBuilt;
  }
}

export const pieDatumFactory = new PieDatumFactory();
