import { faker } from "@faker-js/faker";
import type { YoutubeOembedResponse } from "src/api/endpoints/youtube";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import type { KeysMatch } from "src/types/KeysMatch";

type YoutubeOembedResponseFactoryOptions = Record<string, never>;

class YoutubeOembedResponseFactory extends BaseFactory<
  YoutubeOembedResponse,
  YoutubeOembedResponseFactoryOptions
> {
  build(
    attributes?: Partial<YoutubeOembedResponse>,
    _options?: YoutubeOembedResponseFactoryOptions,
  ): YoutubeOembedResponse {
    const instance: YoutubeOembedResponse = {
      title: faker.music.songName(),
      authorName: faker.person.fullName(),
    };

    const factoryBuilt = mergeFactoryAttributes(instance, attributes);

    const _allKeysMustBeInTheInstance: KeysMatch<
      YoutubeOembedResponse,
      typeof instance
    > = undefined;

    return factoryBuilt;
  }

  rickRoll(attributes?: Partial<YoutubeOembedResponse>): YoutubeOembedResponse {
    return this.build({
      title: "Never Gonna Give You Up",
      authorName: "Rick Astley",
      ...attributes,
    });
  }
}

export const youtubeOembedResponseFactory = new YoutubeOembedResponseFactory();
