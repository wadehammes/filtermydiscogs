import { faker } from "@faker-js/faker";
import { ormTimestamp } from "src/lib/db";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";
import { nullish } from "src/utils/factory.helpers";

export type UserTrack = Pick<
  Models.public_UserTracks,
  | "userId"
  | "trackKey"
  | "youtubeId"
  | "trackTitle"
  | "trackPosition"
  | "releaseTitle"
  | "artist"
  | "instanceId"
  | "discogsReleaseId"
  | "playCount"
  | "listenCount"
  | "lastPlayedAt"
  | "lastListenedAt"
  | "firstPlayedAt"
  | "updatedAt"
>;

type UserTrackPrismaFactoryOptions = {
  userId?: number;
};

class UserTrackPrismaFactory extends BaseFactory<
  UserTrack,
  UserTrackPrismaFactoryOptions
> {
  build(
    attributes?: Partial<UserTrack>,
    options?: UserTrackPrismaFactoryOptions,
  ): UserTrack {
    const userId = options?.userId ?? faker.number.int({ min: 1, max: 9999 });
    const instanceId = faker.string.numeric(4);

    const instance: UserTrack = {
      userId,
      trackKey: `${instanceId}:A1`,
      youtubeId: nullish([faker.string.alphanumeric(11)]) ?? null,
      trackTitle: faker.music.songName(),
      trackPosition: "A1",
      releaseTitle: nullish([faker.music.album()]) ?? null,
      artist: nullish([faker.person.fullName()]) ?? null,
      instanceId,
      discogsReleaseId:
        nullish([faker.number.int({ min: 1, max: 9_999_999 })]) ?? null,
      playCount: 0,
      listenCount: 0,
      lastPlayedAt: nullish([ormTimestamp(faker.date.recent())]) ?? null,
      lastListenedAt: nullish([ormTimestamp(faker.date.recent())]) ?? null,
      firstPlayedAt: ormTimestamp(faker.date.past()),
      updatedAt: ormTimestamp(faker.date.recent()),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<UserTrack, typeof instance> =
      undefined;

    return factoryBuilt;
  }
}

export const userTrackPrismaFactory = new UserTrackPrismaFactory();
