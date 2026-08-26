import { faker } from "@faker-js/faker";
import { type JsonValue, ormTimestamp } from "src/lib/db";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { DiscogsRelease } from "src/types";
import type { KeysMatch } from "src/types/KeysMatch";
import { nullish } from "src/utils/factory.helpers";
import { toPrismaJsonValue } from "src/utils/toPrismaJsonValue";

export type CrateRelease = Pick<
  Models.public_CrateReleases,
  | "userId"
  | "crateId"
  | "instanceId"
  | "releaseData"
  | "addedAt"
  | "foundAt"
  | "sortOrder"
  | "sectionId"
>;

export type CrateReleaseReleaseDataFindManyRow = {
  instanceId: string;
  releaseData: JsonValue;
};

export type CrateReleaseCrateIdRow = {
  crateId: string;
};

export type CrateReleaseReleaseDataOnlyRow = {
  releaseData: JsonValue;
};

export type CrateReleasePreviewQueryRow = {
  crateId: string;
  releaseData: JsonValue;
};

type CrateReleaseFactoryOptions = {
  userId?: number;
  crateId?: string;
};

class CrateReleaseFactory extends BaseFactory<
  CrateRelease,
  CrateReleaseFactoryOptions
> {
  build(
    attributes?: Partial<CrateRelease>,
    options?: CrateReleaseFactoryOptions,
  ): CrateRelease {
    const userId = options?.userId ?? 123;
    const crateId = options?.crateId ?? "crate-1";
    const release = releaseFactory.withDisplayDefaults();

    const instance = {
      userId,
      crateId,
      instanceId: String(release.instance_id),
      releaseData: toPrismaJsonValue(release),
      addedAt: ormTimestamp(faker.date.past()),
      foundAt: nullish([ormTimestamp(faker.date.recent())]) ?? null,
      sortOrder: faker.number.int({ min: 1000, max: 10_000 }),
      sectionId: null,
    } satisfies CrateRelease;

    const factoryBuilt: CrateRelease = {
      ...instance,
      ...(attributes ?? {}),
    };

    const _allKeysMustBeInTheInstance: KeysMatch<
      CrateRelease,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  forInstance(
    instanceId: string,
    attributes: Partial<CrateRelease> = {},
    options?: CrateReleaseFactoryOptions,
  ): CrateRelease {
    return this.build({ instanceId, ...attributes }, options);
  }

  fromDiscogsRelease(
    release: DiscogsRelease,
    attributes: Partial<CrateRelease> = {},
    options?: CrateReleaseFactoryOptions,
  ): CrateRelease {
    return this.build(
      {
        instanceId: String(release.instance_id),
        releaseData: toPrismaJsonValue(release),
        ...attributes,
      },
      options,
    );
  }

  releaseDataFindManyRow(
    release: DiscogsRelease,
    attributes?: Partial<CrateReleaseReleaseDataFindManyRow>,
  ): CrateReleaseReleaseDataFindManyRow {
    const row: CrateReleaseReleaseDataFindManyRow = {
      instanceId: String(release.instance_id),
      releaseData: toPrismaJsonValue(release),
    };

    return {
      ...row,
      ...(attributes ?? {}),
    };
  }

  crateIdFindManyRow(
    crateId: string,
    attributes?: Partial<CrateReleaseCrateIdRow>,
  ): CrateReleaseCrateIdRow {
    return {
      crateId,
      ...attributes,
    };
  }

  releaseDataOnlyFindManyRow(
    release: DiscogsRelease,
    attributes?: Partial<CrateReleaseReleaseDataOnlyRow>,
  ): CrateReleaseReleaseDataOnlyRow {
    return {
      releaseData: toPrismaJsonValue(release),
      ...attributes,
    };
  }

  previewQueryRow(
    crateId: string,
    release: DiscogsRelease,
    attributes?: Partial<CrateReleasePreviewQueryRow>,
  ): CrateReleasePreviewQueryRow {
    return {
      crateId,
      releaseData: toPrismaJsonValue(release),
      ...attributes,
    };
  }
}

export const crateReleaseFactory = new CrateReleaseFactory();
