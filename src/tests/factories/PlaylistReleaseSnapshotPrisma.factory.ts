import { faker } from "@faker-js/faker";
import { ormTimestamp } from "src/lib/db";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { DiscogsRelease } from "src/types";
import type { KeysMatch } from "src/types/KeysMatch";
import { toPrismaJsonValue } from "src/utils/toPrismaJsonValue";

type PlaylistReleaseSnapshotRow = Models.public_PlaylistReleaseSnapshots;

export type PlaylistReleaseSnapshotFindManyRow = {
  instanceId: PlaylistReleaseSnapshotRow["instanceId"];
  releaseData: PlaylistReleaseSnapshotRow["releaseData"];
};

export type PlaylistReleaseSnapshotUpsertResult = {
  userId: PlaylistReleaseSnapshotRow["userId"];
  playlistId: PlaylistReleaseSnapshotRow["playlistId"];
  instanceId: PlaylistReleaseSnapshotRow["instanceId"];
  releaseData: PlaylistReleaseSnapshotRow["releaseData"];
  updatedAt: PlaylistReleaseSnapshotRow["updatedAt"];
};

type PlaylistReleaseSnapshotPrismaFactoryOptions = Record<string, never>;

class PlaylistReleaseSnapshotFindManyRowFactory extends BaseFactory<
  PlaylistReleaseSnapshotFindManyRow,
  PlaylistReleaseSnapshotPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistReleaseSnapshotFindManyRow>,
    _options?: PlaylistReleaseSnapshotPrismaFactoryOptions,
  ): PlaylistReleaseSnapshotFindManyRow {
    const instance: PlaylistReleaseSnapshotFindManyRow = {
      instanceId: faker.string.numeric(4),
      releaseData: toPrismaJsonValue({}),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistReleaseSnapshotFindManyRow,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  fromDiscogsRelease(
    release: DiscogsRelease,
    attributes?: Partial<PlaylistReleaseSnapshotFindManyRow>,
  ): PlaylistReleaseSnapshotFindManyRow {
    return this.build({
      instanceId: String(release.instance_id),
      releaseData: toPrismaJsonValue(release),
      ...attributes,
    });
  }
}

class PlaylistReleaseSnapshotUpsertResultFactory extends BaseFactory<
  PlaylistReleaseSnapshotUpsertResult,
  PlaylistReleaseSnapshotPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistReleaseSnapshotUpsertResult>,
    _options?: PlaylistReleaseSnapshotPrismaFactoryOptions,
  ): PlaylistReleaseSnapshotUpsertResult {
    const instance: PlaylistReleaseSnapshotUpsertResult = {
      userId: faker.number.int({ min: 1, max: 9999 }),
      playlistId: faker.string.uuid(),
      instanceId: faker.string.numeric(4),
      releaseData: toPrismaJsonValue({}),
      updatedAt: ormTimestamp(faker.date.recent()),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistReleaseSnapshotUpsertResult,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const playlistReleaseSnapshotFindManyRowFactory =
  new PlaylistReleaseSnapshotFindManyRowFactory();

export const playlistReleaseSnapshotUpsertResultFactory =
  new PlaylistReleaseSnapshotUpsertResultFactory();
