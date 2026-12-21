import { describe, expect, it } from "@jest/globals";
import { releaseFactory } from "src/tests/factories/Release.factory";
import type { CrateReleaseItem } from "src/types/crate.types";
import { applyE2eCrateLayoutPut } from "./e2eCrateLayoutPut";

const buildReleaseItem = (instanceId: string): CrateReleaseItem => ({
  release: releaseFactory.withDisplayDefaults({ instance_id: instanceId }),
  found_at: null,
  sort_order: 1000,
  section_id: null,
});

describe("applyE2eCrateLayoutPut", () => {
  it("when the payload includes a marker then removes it, returns an empty markers list", () => {
    const releases = [buildReleaseItem("111"), buildReleaseItem("222")];

    const withMarker = applyE2eCrateLayoutPut(
      [
        { kind: "marker", id: "peak-hour", label: "Peak hour" },
        { kind: "release", instance_id: "111" },
        { kind: "release", instance_id: "222" },
      ],
      releases,
    );

    if ("error" in withMarker) {
      throw new Error(withMarker.error);
    }

    expect(withMarker.markers).toHaveLength(1);

    const withoutMarker = applyE2eCrateLayoutPut(
      [
        { kind: "release", instance_id: "111" },
        { kind: "release", instance_id: "222" },
      ],
      releases,
    );

    if ("error" in withoutMarker) {
      throw new Error(withoutMarker.error);
    }

    expect(withoutMarker.markers).toEqual([]);
  });
});
