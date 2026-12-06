import { BaseFactory } from "src/tests/factories/BaseFactory";
import { crateWithCountFactory } from "src/tests/factories/CrateWithCount.factory";
import type { CrateWithCount } from "src/types/crate.types";

export type FetchCratesWireResponse =
  | { data: CrateWithCount[] }
  | { crates: CrateWithCount[] };

type FetchCratesWireResponseFactoryOptions = Record<string, never>;

class FetchCratesWireResponseFactory extends BaseFactory<
  FetchCratesWireResponse,
  FetchCratesWireResponseFactoryOptions
> {
  build(): FetchCratesWireResponse {
    return this.withDataField([crateWithCountFactory.build()]);
  }

  withDataField(crates: CrateWithCount[]): { data: CrateWithCount[] } {
    return { data: crates };
  }

  withCratesField(crates: CrateWithCount[]): { crates: CrateWithCount[] } {
    return { crates };
  }
}

export const fetchCratesWireResponseFactory =
  new FetchCratesWireResponseFactory();
