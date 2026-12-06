import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import { playlistSummaryFactory } from "src/tests/factories/PlaylistSummary.factory";
import type { KeysMatch } from "src/types/KeysMatch";
import type { PlaylistSummary } from "src/types/playlist.types";

export type PlaylistsListApiResponse = {
  playlists: PlaylistSummary[];
};

type PlaylistsListApiResponseFactoryOptions = Record<string, never>;

class PlaylistsListApiResponseFactory extends BaseFactory<
  PlaylistsListApiResponse,
  PlaylistsListApiResponseFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistsListApiResponse>,
    _options?: PlaylistsListApiResponseFactoryOptions,
  ): PlaylistsListApiResponse {
    const instance: PlaylistsListApiResponse = {
      playlists: [playlistSummaryFactory.build()],
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistsListApiResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  withPlaylists(playlists: PlaylistSummary[]): PlaylistsListApiResponse {
    return this.build({ playlists });
  }
}

export const playlistsListApiResponseFactory =
  new PlaylistsListApiResponseFactory();
