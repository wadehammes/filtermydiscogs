import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";
import type { PublicPlaylistEngagementResponse } from "src/types/playlist.types";

type PublicPlaylistEngagementResponseFactoryOptions = Record<string, never>;

class PublicPlaylistEngagementResponseFactory extends BaseFactory<
  PublicPlaylistEngagementResponse,
  PublicPlaylistEngagementResponseFactoryOptions
> {
  build(
    attributes?: Partial<PublicPlaylistEngagementResponse>,
    _options?: PublicPlaylistEngagementResponseFactoryOptions,
  ): PublicPlaylistEngagementResponse {
    const instance: PublicPlaylistEngagementResponse = {
      ok: true,
      shareStats: {
        publicViewCount: faker.number.int({ min: 0, max: 10_000 }),
        publicPlayCount: faker.number.int({ min: 0, max: 10_000 }),
      },
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PublicPlaylistEngagementResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const publicPlaylistEngagementResponseFactory =
  new PublicPlaylistEngagementResponseFactory();
