import { faker } from "@faker-js/faker";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import { playlistTrackRowFactory } from "src/tests/factories/PlaylistTrackRow.factory";
import type { KeysMatch } from "src/types/KeysMatch";
import type { PlaylistTrackRow } from "src/types/playlist.types";

type PlaylistTrackOrmRow = Models.public_PlaylistTracks;
type UserTrackOrmRow = Models.public_UserTracks;

export type PlaylistTrackVoteCountsRow = {
  upCount: PlaylistTrackOrmRow["upCount"];
  downCount: PlaylistTrackOrmRow["downCount"];
};

export type PlaylistTrackCreateResultRow = {
  userId: PlaylistTrackOrmRow["userId"];
  playlistId: PlaylistTrackOrmRow["playlistId"];
  trackKey: PlaylistTrackOrmRow["trackKey"];
  sortOrder: PlaylistTrackOrmRow["sortOrder"];
  upCount: PlaylistTrackOrmRow["upCount"];
  downCount: PlaylistTrackOrmRow["downCount"];
};

type PlaylistTrackPrismaFactoryOptions = Record<string, never>;

class PlaylistTrackVoteCountsRowFactory extends BaseFactory<
  PlaylistTrackVoteCountsRow,
  PlaylistTrackPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistTrackVoteCountsRow>,
    _options?: PlaylistTrackPrismaFactoryOptions,
  ): PlaylistTrackVoteCountsRow {
    const instance: PlaylistTrackVoteCountsRow = {
      upCount: 0,
      downCount: 0,
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistTrackVoteCountsRow,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

class PlaylistTrackCreateResultRowFactory extends BaseFactory<
  PlaylistTrackCreateResultRow,
  PlaylistTrackPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistTrackCreateResultRow>,
    _options?: PlaylistTrackPrismaFactoryOptions,
  ): PlaylistTrackCreateResultRow {
    const instance: PlaylistTrackCreateResultRow = {
      userId: faker.number.int({ min: 1, max: 9999 }),
      playlistId: faker.string.uuid(),
      trackKey: `${faker.string.numeric(4)}:A1`,
      sortOrder: faker.number.int({ min: 1, max: 50 }),
      upCount: 0,
      downCount: 0,
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistTrackCreateResultRow,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  fromTrackMetadata(
    userId: number,
    playlistId: string,
    trackKey: string,
    sortOrder: number,
    attributes: Partial<PlaylistTrackCreateResultRow> = {},
  ): PlaylistTrackCreateResultRow {
    return this.build({
      userId,
      playlistId,
      trackKey,
      sortOrder,
      ...attributes,
    });
  }
}

export type PlaylistDetailTrackJoinUserTrackRow = {
  trackTitle: UserTrackOrmRow["trackTitle"];
  trackPosition: UserTrackOrmRow["trackPosition"];
  instanceId: UserTrackOrmRow["instanceId"];
  artist: UserTrackOrmRow["artist"];
  releaseTitle: UserTrackOrmRow["releaseTitle"];
  youtubeId: UserTrackOrmRow["youtubeId"];
  discogsReleaseId: UserTrackOrmRow["discogsReleaseId"];
};

export type PlaylistDetailTrackJoinRow = {
  sortOrder: PlaylistTrackOrmRow["sortOrder"];
  trackKey: PlaylistTrackOrmRow["trackKey"];
  upCount: PlaylistTrackOrmRow["upCount"];
  downCount: PlaylistTrackOrmRow["downCount"];
  userTrack: PlaylistDetailTrackJoinUserTrackRow | null;
};

export const playlistTrackVoteCountsRowFactory =
  new PlaylistTrackVoteCountsRowFactory();

export const playlistTrackCreateResultRowFactory =
  new PlaylistTrackCreateResultRowFactory();

export const playlistDetailTrackJoinRowFromDomain = (
  track: PlaylistTrackRow,
): PlaylistDetailTrackJoinRow => ({
  sortOrder: track.sort_order,
  trackKey: track.track_key,
  upCount: track.upCount,
  downCount: track.downCount,
  userTrack: {
    trackTitle: track.track_title,
    trackPosition: track.track_position,
    instanceId: track.instance_id,
    artist: track.artist,
    releaseTitle: track.release_title,
    youtubeId: track.youtube_id,
    discogsReleaseId: track.discogs_release_id,
  },
});

class PlaylistDetailTrackJoinRowFactory extends BaseFactory<
  PlaylistDetailTrackJoinRow,
  PlaylistTrackPrismaFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistDetailTrackJoinRow>,
    _options?: PlaylistTrackPrismaFactoryOptions,
  ): PlaylistDetailTrackJoinRow {
    const fromDomain = playlistDetailTrackJoinRowFromDomain(
      playlistTrackRowFactory.build({
        track_key: "instance-9001:A1",
        track_position: "A1",
        instance_id: "instance-9001",
        track_title: "Track one",
        youtube_id: null,
        discogs_release_id: null,
      }),
    );

    const factoryBuilt = mergeFactoryAttributes(fromDomain, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistDetailTrackJoinRow,
      typeof fromDomain
    > = undefined;

    return factoryBuilt;
  }

  fromTrackRow(
    track: PlaylistTrackRow,
    attributes?: Partial<PlaylistDetailTrackJoinRow>,
  ): PlaylistDetailTrackJoinRow {
    return mergeFactoryAttributes(
      playlistDetailTrackJoinRowFromDomain(track),
      attributes,
    );
  }
}

export const playlistDetailTrackJoinRowFactory =
  new PlaylistDetailTrackJoinRowFactory();
