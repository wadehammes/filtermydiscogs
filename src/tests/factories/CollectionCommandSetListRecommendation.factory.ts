import { faker } from "@faker-js/faker";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { collectionCommandSetListPickFactory } from "src/tests/factories/CollectionCommandSetListPick.factory";

type CollectionCommandSetListRecommendationFactoryOptions = Record<
  string,
  never
>;

class CollectionCommandSetListRecommendationFactory extends BaseFactory<
  CollectionCommandSetListRecommendation,
  CollectionCommandSetListRecommendationFactoryOptions
> {
  build(
    attributes?: Partial<CollectionCommandSetListRecommendation>,
    _options?: CollectionCommandSetListRecommendationFactoryOptions,
  ): CollectionCommandSetListRecommendation {
    const defaultReleaseIds = [1, 2, 3, 4, 5, 6, 7, 8];

    return {
      setTitle: faker.music.genre(),
      arcSummary: faker.lorem.sentence(),
      suggestedCrateName: faker.word.words({ count: 2 }),
      picks:
        collectionCommandSetListPickFactory.orderedForReleaseIds(
          defaultReleaseIds,
        ),
      ...attributes,
    };
  }

  forReleaseIds(
    releaseIds: number[],
    attributes?: Partial<CollectionCommandSetListRecommendation>,
  ): CollectionCommandSetListRecommendation {
    return this.build({
      picks:
        collectionCommandSetListPickFactory.orderedForReleaseIds(releaseIds),
      ...attributes,
    });
  }
}

export const collectionCommandSetListRecommendationFactory =
  new CollectionCommandSetListRecommendationFactory();
