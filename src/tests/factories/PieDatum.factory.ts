import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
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
    } satisfies PieDatum;

    return mergeFactoryAttributes(instance, attributes);
  }
}

export const pieDatumFactory = new PieDatumFactory();
