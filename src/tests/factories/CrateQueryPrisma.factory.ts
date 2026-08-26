import { faker } from "@faker-js/faker";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

export type CrateIdRow = Pick<Models.public_Crates, "id">;

type CrateQueryPrismaFactoryOptions = Record<string, never>;

class CrateIdRowFactory extends BaseFactory<
  CrateIdRow,
  CrateQueryPrismaFactoryOptions
> {
  build(
    attributes?: Partial<CrateIdRow>,
    _options?: CrateQueryPrismaFactoryOptions,
  ): CrateIdRow {
    const instance: CrateIdRow = {
      id: faker.string.uuid(),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<CrateIdRow, typeof instance> =
      undefined;

    return factoryBuilt;
  }
}

export const crateIdRowFactory = new CrateIdRowFactory();
