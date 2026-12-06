import type { UserTrackYoutubeOverrideBody } from "src/lib/validation/userTrack.schemas";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import { trackMetadataBodyFactory } from "src/tests/factories/TrackMetadataBody.factory";
import type { KeysMatch } from "src/types/KeysMatch";

type UserTrackYoutubeOverrideBodyFactoryOptions = Record<string, never>;

class UserTrackYoutubeOverrideBodyFactory extends BaseFactory<
  UserTrackYoutubeOverrideBody,
  UserTrackYoutubeOverrideBodyFactoryOptions
> {
  build(
    attributes?: Partial<UserTrackYoutubeOverrideBody>,
    _options?: UserTrackYoutubeOverrideBodyFactoryOptions,
  ): UserTrackYoutubeOverrideBody {
    const metadata = trackMetadataBodyFactory.opening();
    const instance: UserTrackYoutubeOverrideBody = {
      track_key: metadata.track_key,
      track_title: metadata.track_title,
      track_position: metadata.track_position,
      instance_id: metadata.instance_id,
      youtube_id: "dQw4w9WgXcQ",
      artist: metadata.artist,
      release_title: metadata.release_title,
      ...(attributes ?? {}),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      UserTrackYoutubeOverrideBody,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  cleared(
    attributes?: Partial<UserTrackYoutubeOverrideBody>,
  ): UserTrackYoutubeOverrideBody {
    return this.build({
      youtube_id: null,
      ...attributes,
    });
  }
}

export const userTrackYoutubeOverrideBodyFactory =
  new UserTrackYoutubeOverrideBodyFactory();
