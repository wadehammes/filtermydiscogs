import { faker } from "@faker-js/faker";
import { ormTimestamp } from "src/lib/db";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

export type PlaylistIdRow = Pick<Models.public_Playlists, "id">;

export type PlaylistTrackMaxSortOrderAggregate = {
  maxSortOrder: number | null;
};

export type PlaylistListFindManyRow = Pick<
  Models.public_Playlists,
  | "id"
  | "name"
  | "private"
  | "publicViewCount"
  | "publicPlayCount"
  | "createdAt"
  | "updatedAt"
> & {
  playlistTracks: number;
};

export type PlaylistListFindManyWithTrackKeyRow = PlaylistListFindManyRow & {
  tracks: PlaylistTrackKeyOnlyRow[];
};

export type PlaylistDetailFindUniqueRow = Pick<
  Models.public_Playlists,
  | "id"
  | "name"
  | "private"
  | "publicViewCount"
  | "publicPlayCount"
  | "publicDescription"
  | "createdAt"
  | "updatedAt"
> & {
  tracks: import("src/tests/factories/PlaylistTrackPrisma.factory").PlaylistDetailTrackJoinRow[];
};

export type PlaylistTrackKeyOnlyRow = Pick<
  Models.public_PlaylistTracks,
  "trackKey"
>;

type PlaylistQueryPrismaFactoryOptions = Record<string, never>;

class PlaylistIdRowFactory extends BaseFactory<
  PlaylistIdRow,
  PlaylistQueryPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistIdRow>,
    _options?: PlaylistQueryPrismaFactoryOptions,
  ): PlaylistIdRow {
    const instance: PlaylistIdRow = {
      id: faker.string.uuid(),
    };

    return mergeFactoryAttributes(instance, attributes);
  }
}

class PlaylistTrackMaxSortOrderAggregateFactory extends BaseFactory<
  PlaylistTrackMaxSortOrderAggregate,
  PlaylistQueryPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistTrackMaxSortOrderAggregate>,
    _options?: PlaylistQueryPrismaFactoryOptions,
  ): PlaylistTrackMaxSortOrderAggregate {
    const instance: PlaylistTrackMaxSortOrderAggregate = {
      maxSortOrder: null,
    };

    return mergeFactoryAttributes(instance, attributes);
  }
}

class PlaylistDetailFindUniqueRowFactory extends BaseFactory<
  PlaylistDetailFindUniqueRow,
  PlaylistQueryPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistDetailFindUniqueRow>,
    _options?: PlaylistQueryPrismaFactoryOptions,
  ): PlaylistDetailFindUniqueRow {
    const created = faker.date.past();
    const updated = faker.date.between({ from: created, to: new Date() });

    const instance: PlaylistDetailFindUniqueRow = {
      id: faker.string.uuid(),
      name: faker.helpers.arrayElement(["Sunday", "Public mix"]),
      private: false,
      publicViewCount: 0,
      publicPlayCount: 0,
      publicDescription: null,
      createdAt: ormTimestamp(created),
      updatedAt: ormTimestamp(updated),
      tracks: [],
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistDetailFindUniqueRow,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

class PlaylistTrackKeyOnlyRowFactory extends BaseFactory<
  PlaylistTrackKeyOnlyRow,
  PlaylistQueryPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistTrackKeyOnlyRow>,
    _options?: PlaylistQueryPrismaFactoryOptions,
  ): PlaylistTrackKeyOnlyRow {
    const instance: PlaylistTrackKeyOnlyRow = {
      trackKey: `${faker.string.numeric(4)}:A1`,
    };

    return mergeFactoryAttributes(instance, attributes);
  }
}

export const playlistIdRowFactory = new PlaylistIdRowFactory();
export const playlistTrackMaxSortOrderAggregateFactory =
  new PlaylistTrackMaxSortOrderAggregateFactory();
export const playlistDetailFindUniqueRowFactory =
  new PlaylistDetailFindUniqueRowFactory();
export const playlistTrackKeyOnlyRowFactory =
  new PlaylistTrackKeyOnlyRowFactory();
