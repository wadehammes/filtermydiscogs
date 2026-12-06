import { faker } from "@faker-js/faker";
import { BaseFactory } from "src/tests/factories/BaseFactory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";

type BuildVersionResponse = {
  version: string;
};

type BuildVersionResponseFactoryOptions = Record<string, never>;

class BuildVersionResponseFactory extends BaseFactory<
  BuildVersionResponse,
  BuildVersionResponseFactoryOptions
> {
  build(
    attributes?: Partial<BuildVersionResponse>,
    _options?: BuildVersionResponseFactoryOptions,
  ): BuildVersionResponse {
    return mergeFactoryAttributes(
      { version: faker.git.commitSha({ length: 7 }) },
      attributes,
    );
  }
}

export const buildVersionResponseFactory = new BuildVersionResponseFactory();
