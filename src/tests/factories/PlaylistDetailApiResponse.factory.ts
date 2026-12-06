import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import { playlistDetailFactory } from "src/tests/factories/PlaylistDetail.factory";
import type { KeysMatch } from "src/types/KeysMatch";
import type { PlaylistDetail } from "src/types/playlist.types";

export type PlaylistDetailApiResponse = {
  playlist: PlaylistDetail;
};

type PlaylistDetailApiResponseFactoryOptions = Record<string, never>;

class PlaylistDetailApiResponseFactory extends BaseFactory<
  PlaylistDetailApiResponse,
  PlaylistDetailApiResponseFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistDetailApiResponse>,
    _options?: PlaylistDetailApiResponseFactoryOptions,
  ): PlaylistDetailApiResponse {
    const instance: PlaylistDetailApiResponse = {
      playlist: playlistDetailFactory.build(),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistDetailApiResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  wrap(playlist: PlaylistDetail): PlaylistDetailApiResponse {
    return this.build({ playlist });
  }
}

export const playlistDetailApiResponseFactory =
  new PlaylistDetailApiResponseFactory();
