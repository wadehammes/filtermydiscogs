import { BaseFactory } from "src/tests/factories/BaseFactory";
import type { KeysMatch } from "src/types/KeysMatch";

export type ApiOkResponse = {
  ok: true;
};

type ApiOkResponseFactoryOptions = Record<string, never>;

class ApiOkResponseFactory extends BaseFactory<
  ApiOkResponse,
  ApiOkResponseFactoryOptions
> {
  build(
    _attributes?: Partial<ApiOkResponse>,
    _options?: ApiOkResponseFactoryOptions,
  ): ApiOkResponse {
    const instance: ApiOkResponse = {
      ok: true,
    };

    const _allKeysMustBeInTheInstance: KeysMatch<
      ApiOkResponse,
      typeof instance
    > = undefined;

    return instance;
  }
}

export const apiOkResponseFactory = new ApiOkResponseFactory();
