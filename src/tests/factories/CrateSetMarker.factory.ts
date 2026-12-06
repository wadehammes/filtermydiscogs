import { faker } from "@faker-js/faker";
import { ormTimestamp } from "src/lib/db";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";
import { nullish } from "src/utils/factory.helpers";

type CrateSetMarkerRow = Models.public_CrateSetMarkers;

export type CrateSetMarker = {
  userId: CrateSetMarkerRow["userId"];
  crateId: CrateSetMarkerRow["crateId"];
  id: CrateSetMarkerRow["id"];
  label: CrateSetMarkerRow["label"];
  sortOrder: CrateSetMarkerRow["sortOrder"];
  parentId: CrateSetMarkerRow["parentId"];
  accentKey: CrateSetMarkerRow["accentKey"];
  createdAt: CrateSetMarkerRow["createdAt"];
  updatedAt: CrateSetMarkerRow["updatedAt"];
};

type CrateSetMarkerFactoryOptions = {
  userId?: number;
  crateId?: string;
};

class CrateSetMarkerFactory extends BaseFactory<
  CrateSetMarker,
  CrateSetMarkerFactoryOptions
> {
  build(
    attributes?: Partial<CrateSetMarker>,
    options?: CrateSetMarkerFactoryOptions,
  ): CrateSetMarker {
    const userId = options?.userId ?? faker.number.int({ min: 1, max: 9999 });
    const crateId = options?.crateId ?? faker.string.uuid();

    const instance: CrateSetMarker = {
      userId,
      crateId,
      id: faker.string.uuid(),
      label: faker.word.noun(),
      sortOrder: faker.number.int({ min: 1000, max: 10_000 }),
      parentId: nullish([faker.string.uuid()]) ?? null,
      accentKey: nullish([faker.color.human()]) ?? null,
      createdAt: ormTimestamp(faker.date.past()),
      updatedAt: ormTimestamp(faker.date.recent()),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      CrateSetMarker,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const crateSetMarkerFactory = new CrateSetMarkerFactory();
