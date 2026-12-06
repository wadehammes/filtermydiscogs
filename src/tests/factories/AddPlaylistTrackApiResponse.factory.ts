import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

export type AddPlaylistTrackApiResponse = {
  sort_order: number;
};

type AddPlaylistTrackApiResponseFactoryOptions = Record<string, never>;

class AddPlaylistTrackApiResponseFactory extends BaseFactory<
  AddPlaylistTrackApiResponse,
  AddPlaylistTrackApiResponseFactoryOptions
> {
  build(
    attributes?: Partial<AddPlaylistTrackApiResponse>,
    _options?: AddPlaylistTrackApiResponseFactoryOptions,
  ): AddPlaylistTrackApiResponse {
    const instance: AddPlaylistTrackApiResponse = {
      sort_order: 1000,
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      AddPlaylistTrackApiResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }
}

export const addPlaylistTrackApiResponseFactory =
  new AddPlaylistTrackApiResponseFactory();
