import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import { playlistSummaryFactory } from "src/tests/factories/PlaylistSummary.factory";
import type { KeysMatch } from "src/types/KeysMatch";
import type { PlaylistSummary } from "src/types/playlist.types";

export type PlaylistSummaryApiResponse = {
  playlist: PlaylistSummary;
};

type PlaylistSummaryApiResponseFactoryOptions = Record<string, never>;

class PlaylistSummaryApiResponseFactory extends BaseFactory<
  PlaylistSummaryApiResponse,
  PlaylistSummaryApiResponseFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistSummaryApiResponse>,
    _options?: PlaylistSummaryApiResponseFactoryOptions,
  ): PlaylistSummaryApiResponse {
    const instance: PlaylistSummaryApiResponse = {
      playlist: playlistSummaryFactory.build(),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistSummaryApiResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  wrap(playlist: PlaylistSummary): PlaylistSummaryApiResponse {
    return this.build({ playlist });
  }
}

export const playlistSummaryApiResponseFactory =
  new PlaylistSummaryApiResponseFactory();
