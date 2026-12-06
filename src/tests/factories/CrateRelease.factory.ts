import { faker } from "@faker-js/faker";
import { ormTimestamp } from "src/lib/db";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { DiscogsRelease } from "src/types";
import type { KeysMatch } from "src/types/KeysMatch";
import { nullish } from "src/utils/factory.helpers";
import { toPrismaJsonValue } from "src/utils/toPrismaJsonValue";

type CrateReleaseRow = Models.public_CrateReleases;

export type CrateRelease = {
  userId: CrateReleaseRow["userId"];
  crateId: CrateReleaseRow["crateId"];
  instanceId: CrateReleaseRow["instanceId"];
  releaseData: CrateReleaseRow["releaseData"];
  addedAt: CrateReleaseRow["addedAt"];
  foundAt: CrateReleaseRow["foundAt"];
  sortOrder: CrateReleaseRow["sortOrder"];
  sectionId: CrateReleaseRow["sectionId"];
};

export type CrateReleaseReleaseDataFindManyRow = {
  instanceId: CrateReleaseRow["instanceId"];
  releaseData: CrateReleaseRow["releaseData"];
};

export type CrateReleaseCrateIdRow = {
  crateId: CrateReleaseRow["crateId"];
};

export type CrateReleaseReleaseDataOnlyRow = {
  releaseData: CrateReleaseRow["releaseData"];
};

export type CrateReleasePreviewQueryRow = {
  crateId: CrateReleaseRow["crateId"];
  releaseData: CrateReleaseRow["releaseData"];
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

  releaseDataFirstRow(
    release: DiscogsRelease,
    attributes?: Partial<CrateReleaseReleaseDataOnlyRow>,
  ): CrateReleaseReleaseDataOnlyRow {
    return this.releaseDataOnlyFindManyRow(release, attributes);
  }

  invalidReleaseDataFirstRow(
    attributes?: Partial<CrateReleaseReleaseDataOnlyRow>,
  ): CrateReleaseReleaseDataOnlyRow {
    return {
      releaseData: toPrismaJsonValue({ invalid: true }),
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
