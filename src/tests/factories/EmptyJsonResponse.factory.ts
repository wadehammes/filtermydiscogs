import { BaseFactory } from "src/tests/factories/BaseFactory";

export type EmptyJsonResponse = Record<string, never>;

type EmptyJsonResponseFactoryOptions = Record<string, never>;

class EmptyJsonResponseFactory extends BaseFactory<
  EmptyJsonResponse,
  EmptyJsonResponseFactoryOptions
> {
  build(): EmptyJsonResponse {
    return {};
  }
}

export const emptyJsonResponseFactory = new EmptyJsonResponseFactory();
