import { faker } from "@faker-js/faker";
import type { CollectionCommandSetListCandidate } from "src/lib/validation/collectionCommandSetList.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";

type CollectionCommandSetListCandidateFactoryOptions = {
  releaseId?: number;
};

class CollectionCommandSetListCandidateFactory extends BaseFactory<
  CollectionCommandSetListCandidate,
  CollectionCommandSetListCandidateFactoryOptions
> {
  build(
    attributes?: Partial<CollectionCommandSetListCandidate>,
    options?: CollectionCommandSetListCandidateFactoryOptions,
  ): CollectionCommandSetListCandidate {
    const releaseId =
      options?.releaseId ??
      attributes?.releaseId ??
      faker.number.int({ min: 1, max: 9_999_999 });

    return {
      releaseId,
      artist: faker.person.fullName(),
      title: faker.music.songName(),
      year: faker.number.int({ min: 1970, max: 2024 }),
      styles: [faker.music.genre()],
      genres: ["Electronic"],
      formats: ["Vinyl [LP, Album]"],
      labels: ["Test Records (TEST-001)"],
      rating: faker.number.int({ min: 0, max: 5 }),
      dateAdded: "2024-01-15",
      ...attributes,
    };
  }

  poolRow(
    attributes: Partial<CollectionCommandSetListCandidate> & {
      artist: string;
      releaseId?: number;
    },
  ): CollectionCommandSetListCandidate {
    return this.build(attributes, {
      ...(attributes.releaseId !== undefined
        ? { releaseId: attributes.releaseId }
        : {}),
    });
  }

  catalog(
    quantity: number,
    attributes?: Partial<CollectionCommandSetListCandidate>,
  ): CollectionCommandSetListCandidate[] {
    return Array.from({ length: quantity }, (_, index) =>
      this.build(
        { ...attributes, releaseId: index + 1 },
        { releaseId: index + 1 },
      ),
    );
  }
}

export const collectionCommandSetListCandidateFactory =
  new CollectionCommandSetListCandidateFactory();
