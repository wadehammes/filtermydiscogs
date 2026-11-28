import { faker } from "@faker-js/faker";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";

type SetListPick = CollectionCommandSetListRecommendation["picks"][number];

type CollectionCommandSetListPickFactoryOptions = Record<string, never>;

class CollectionCommandSetListPickFactory extends BaseFactory<
  SetListPick,
  CollectionCommandSetListPickFactoryOptions
> {
  build(
    attributes?: Partial<SetListPick>,
    _options?: CollectionCommandSetListPickFactoryOptions,
  ): SetListPick {
    return {
      releaseId: faker.number.int({ min: 1, max: 9_999 }),
      position: faker.number.int({ min: 1, max: 24 }),
      role: "ramp",
      rationale: faker.lorem.sentence(),
      ...attributes,
    };
  }

  orderedForReleaseIds(releaseIds: number[]): SetListPick[] {
    return releaseIds.map((releaseId, index) =>
      this.build({
        releaseId,
        position: index + 1,
        role: index === 0 ? "open" : "ramp",
      }),
    );
  }
}

export const collectionCommandSetListPickFactory =
  new CollectionCommandSetListPickFactory();
