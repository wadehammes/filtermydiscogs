import {
  PLAYLIST_TRACK_VOTE_DOWN,
  PLAYLIST_TRACK_VOTE_UP,
} from "src/constants/playlistTrackVote.constants";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";
import type { PlaylistTrackVoteResponse } from "src/types/playlist.types";

type PlaylistTrackVoteResponseFactoryOptions = Record<string, never>;

class PlaylistTrackVoteResponseFactory extends BaseFactory<
  PlaylistTrackVoteResponse,
  PlaylistTrackVoteResponseFactoryOptions
> {
  build(
    attributes?: Partial<PlaylistTrackVoteResponse>,
    _options?: PlaylistTrackVoteResponseFactoryOptions,
  ): PlaylistTrackVoteResponse {
    const instance: PlaylistTrackVoteResponse = {
      ok: true,
      track_key: "9001:A1",
      upCount: 1,
      downCount: 0,
      viewerVote: PLAYLIST_TRACK_VOTE_UP,
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      PlaylistTrackVoteResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  afterUpVote(
    attributes: Partial<PlaylistTrackVoteResponse> = {},
  ): PlaylistTrackVoteResponse {
    return this.build({
      upCount: 1,
      downCount: 0,
      viewerVote: PLAYLIST_TRACK_VOTE_UP,
      ...attributes,
    });
  }

  afterDownVote(
    attributes: Partial<PlaylistTrackVoteResponse> = {},
  ): PlaylistTrackVoteResponse {
    return this.build({
      upCount: 0,
      downCount: 1,
      viewerVote: PLAYLIST_TRACK_VOTE_DOWN,
      ...attributes,
    });
  }
}

export const playlistTrackVoteResponseFactory =
  new PlaylistTrackVoteResponseFactory();
