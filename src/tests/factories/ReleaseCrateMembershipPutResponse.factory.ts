import { BaseFactory } from "src/tests/factories/BaseFactory";
import { crateMutationSuccessFactory } from "src/tests/factories/CrateMutationSuccess.factory";
import type { MutationSuccess } from "src/tests/factories/MutationSuccess.factory";
import { mergeFactoryAttributes } from "src/tests/factories/mergeFactoryAttributes";
import { releaseCrateMembershipResponseFactory } from "src/tests/factories/ReleaseCrateMembershipResponse.factory";
import type { ReleaseCrateMembershipResponse } from "src/types/crate.types";

export type ReleaseCrateMembershipPutResponse = MutationSuccess &
  ReleaseCrateMembershipResponse;

type ReleaseCrateMembershipPutResponseFactoryOptions = Record<string, never>;

class ReleaseCrateMembershipPutResponseFactory extends BaseFactory<
  ReleaseCrateMembershipPutResponse,
  ReleaseCrateMembershipPutResponseFactoryOptions
> {
  build(
    attributes?: Partial<ReleaseCrateMembershipPutResponse>,
    _options?: ReleaseCrateMembershipPutResponseFactoryOptions,
  ): ReleaseCrateMembershipPutResponse {
    return mergeFactoryAttributes(
      {
        ...crateMutationSuccessFactory.build(),
        ...releaseCrateMembershipResponseFactory.build(),
      },
      attributes,
    );
  }

  forCrateIds(crateIds: string[]): ReleaseCrateMembershipPutResponse {
    return this.build({
      ...releaseCrateMembershipResponseFactory.build({ crateIds }),
    });
  }
}

export const releaseCrateMembershipPutResponseFactory =
  new ReleaseCrateMembershipPutResponseFactory();
