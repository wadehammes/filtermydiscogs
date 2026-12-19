import { faker } from "@faker-js/faker";
import { ormTimestamp } from "src/lib/db";
import type { Models } from "src/prisma/contract.d";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";
import { nullish } from "src/utils/factory.helpers";

type UserTrackRow = Models.public_UserTracks;

export type UserTrack = {
  userId: UserTrackRow["userId"];
  trackKey: UserTrackRow["trackKey"];
  youtubeId: UserTrackRow["youtubeId"];
  youtubeIdUserSet: UserTrackRow["youtubeIdUserSet"];
  trackTitle: UserTrackRow["trackTitle"];
  trackPosition: UserTrackRow["trackPosition"];
  releaseTitle: UserTrackRow["releaseTitle"];
  artist: UserTrackRow["artist"];
  instanceId: UserTrackRow["instanceId"];
  discogsReleaseId: UserTrackRow["discogsReleaseId"];
  playCount: UserTrackRow["playCount"];
  listenCount: UserTrackRow["listenCount"];
  lastPlayedAt: UserTrackRow["lastPlayedAt"];
  lastListenedAt: UserTrackRow["lastListenedAt"];
  firstPlayedAt: UserTrackRow["firstPlayedAt"];
  updatedAt: UserTrackRow["updatedAt"];
};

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
      youtubeIdUserSet: false,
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
