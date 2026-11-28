import { faker } from "@faker-js/faker";
import type { collectionCommandSetListGenerationSchema } from "src/lib/validation/collectionCommandSetList.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { collectionCommandSetListPickFactory } from "src/tests/factories/CollectionCommandSetListPick.factory";
import type { z } from "zod";

export type CollectionCommandSetListGeneration = z.infer<
  typeof collectionCommandSetListGenerationSchema
>;

type CollectionCommandSetListGenerationFactoryOptions = Record<string, never>;

class CollectionCommandSetListGenerationFactory extends BaseFactory<
  CollectionCommandSetListGeneration,
  CollectionCommandSetListGenerationFactoryOptions
> {
  build(
    attributes?: Partial<CollectionCommandSetListGeneration>,
    _options?: CollectionCommandSetListGenerationFactoryOptions,
  ): CollectionCommandSetListGeneration {
    const defaultReleaseIds = [1, 2, 3, 4, 5, 6, 7, 8];

    return {
      setTitle: faker.music.genre(),
      arcSummary: faker.lorem.sentence(),
      suggestedCrateName: faker.word.words({ count: 2 }),
      confidenceNotes: "",
      picks:
        collectionCommandSetListPickFactory.orderedForReleaseIds(
          defaultReleaseIds,
        ),
      ...attributes,
    };
  }

  withInvalidPick(
    releaseId: number,
    attributes?: Partial<CollectionCommandSetListGeneration>,
  ): CollectionCommandSetListGeneration {
    const base = this.build(attributes);
    return {
      ...base,
      picks: [
        ...base.picks,
        collectionCommandSetListPickFactory.build({
          releaseId,
          position: base.picks.length + 1,
        }),
      ],
    };
  }

  withTooFewPicks(
    attributes?: Partial<CollectionCommandSetListGeneration>,
  ): CollectionCommandSetListGeneration {
    return this.build({
      picks: collectionCommandSetListPickFactory.orderedForReleaseIds([1]),
      ...attributes,
    });
  }
}

export const collectionCommandSetListGenerationFactory =
  new CollectionCommandSetListGenerationFactory();
