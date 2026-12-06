import { faker } from "@faker-js/faker";
import { ormTimestamp } from "src/lib/db";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { PlaylistDetailTrackJoinRow } from "src/tests/factories/PlaylistTrackPrisma.factory";
import type { KeysMatch } from "src/types/KeysMatch";
import { definedProps } from "src/utils/definedProps";

type PlaylistRow = Models.public_Playlists;
type PlaylistTrackRow = Models.public_PlaylistTracks;

export type PlaylistIdRow = {
  id: PlaylistRow["id"];
};

export type PlaylistTrackMaxSortOrderAggregate = {
  maxSortOrder: number | null;
};

export type PlaylistListFindManyRow = {
  id: PlaylistRow["id"];
  name: PlaylistRow["name"];
  private: PlaylistRow["private"];
  publicViewCount: PlaylistRow["publicViewCount"];
  publicPlayCount: PlaylistRow["publicPlayCount"];
  createdAt: PlaylistRow["createdAt"];
  updatedAt: PlaylistRow["updatedAt"];
  playlistTracks: number;
};

export type PlaylistListFindManyWithTrackKeyRow = PlaylistListFindManyRow & {
  tracks: PlaylistTrackKeyOnlyRow[];
};

export type PlaylistDetailFirstRow = {
  id: PlaylistRow["id"];
  name: PlaylistRow["name"];
  private: PlaylistRow["private"];
  publicViewCount: PlaylistRow["publicViewCount"];
  publicPlayCount: PlaylistRow["publicPlayCount"];
  publicDescription: PlaylistRow["publicDescription"];
  createdAt: PlaylistRow["createdAt"];
  updatedAt: PlaylistRow["updatedAt"];
};

export type PlaylistDetailFindUniqueRow = PlaylistDetailFirstRow & {
  tracks: PlaylistDetailTrackJoinRow[];
};

export type PlaylistTrackPlaylistIdRow = {
  playlistId: PlaylistTrackRow["playlistId"];
};

export type PlaylistTrackKeyOnlyRow = {
  trackKey: PlaylistTrackRow["trackKey"];
};

type PlaylistQueryPrismaFactoryOptions = Record<string, never>;

const playlistDetailFirstAttributes = (
  attributes?: Partial<PlaylistDetailFindUniqueRow>,
): Partial<PlaylistDetailFirstRow> | undefined => {
  if (!attributes) {
    return undefined;
  }

  return definedProps({
    id: attributes.id,
    name: attributes.name,
    private: attributes.private,
    publicViewCount: attributes.publicViewCount,
    publicPlayCount: attributes.publicPlayCount,
    publicDescription: attributes.publicDescription,
    createdAt: attributes.createdAt,
    updatedAt: attributes.updatedAt,
  });
};

const buildPlaylistDetailFirstRow = (
  attributes?: Partial<PlaylistDetailFirstRow>,
): PlaylistDetailFirstRow => {
  const created = faker.date.past();
  const updated = faker.date.between({ from: created, to: new Date() });

  const instance: PlaylistDetailFirstRow = {
    id: faker.string.uuid(),
    name: faker.helpers.arrayElement(["Sunday", "Public mix"]),
    private: false,
    publicViewCount: 0,
    publicPlayCount: 0,
    publicDescription: null,
    createdAt: ormTimestamp(created),
    updatedAt: ormTimestamp(updated),
  };

  return mergeFactoryAttributes(instance, attributes);
};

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
    const tracks = attributes?.tracks ?? [];
    const firstRow = buildPlaylistDetailFirstRow(
      playlistDetailFirstAttributes(attributes),
    );

    const instance: PlaylistDetailFindUniqueRow = {
      ...firstRow,
      tracks,
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistDetailFindUniqueRow,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  forFirstQuery(
    attributes: Partial<PlaylistDetailFirstRow> = {},
  ): PlaylistDetailFirstRow {
    return buildPlaylistDetailFirstRow(attributes);
  }
}

class PlaylistTrackPlaylistIdRowFactory extends BaseFactory<
  PlaylistTrackPlaylistIdRow,
  PlaylistQueryPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistTrackPlaylistIdRow>,
    _options?: PlaylistQueryPrismaFactoryOptions,
  ): PlaylistTrackPlaylistIdRow {
    const instance: PlaylistTrackPlaylistIdRow = {
      playlistId: faker.string.uuid(),
    };

    return mergeFactoryAttributes(instance, attributes);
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
export const playlistTrackPlaylistIdRowFactory =
  new PlaylistTrackPlaylistIdRowFactory();
export const playlistTrackKeyOnlyRowFactory =
  new PlaylistTrackKeyOnlyRowFactory();
