import { describe, expect, it } from "@jest/globals";
import { collectionCommandSetListPickFactory } from "src/tests/factories/CollectionCommandSetListPick.factory";
import { normalizeCollectionCommandSetListRolesByPosition } from "src/utils/normalizeCollectionCommandSetListRolesByPosition";

describe("normalizeCollectionCommandSetListRolesByPosition", () => {
  it("when close appears before the last pick, demotes it to ramp", () => {
    const picks = [
      collectionCommandSetListPickFactory.build({
        releaseId: 1,
        position: 1,
        role: "open",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 2,
        position: 2,
        role: "close",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 3,
        position: 3,
        role: "ramp",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 4,
        position: 4,
        role: "close",
      }),
    ];

    const result = normalizeCollectionCommandSetListRolesByPosition(picks);

    expect(result.map((pick) => pick.role)).toEqual([
      "open",
      "ramp",
      "ramp",
      "close",
    ]);
  });

  it("when open is not on the first pick, forces open at position one and demotes other opens", () => {
    const picks = [
      collectionCommandSetListPickFactory.build({
        releaseId: 1,
        position: 1,
        role: "ramp",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 2,
        position: 2,
        role: "open",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 3,
        position: 3,
        role: "peak",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 4,
        position: 4,
        role: "close",
      }),
    ];

    const result = normalizeCollectionCommandSetListRolesByPosition(picks);

    expect(result.map((pick) => pick.role)).toEqual([
      "open",
      "ramp",
      "peak",
      "close",
    ]);
  });

  it("when multiple peaks are returned, keeps the first middle peak only", () => {
    const picks = [
      collectionCommandSetListPickFactory.build({
        releaseId: 1,
        position: 1,
        role: "open",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 2,
        position: 2,
        role: "peak",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 3,
        position: 3,
        role: "peak",
      }),
      collectionCommandSetListPickFactory.build({
        releaseId: 4,
        position: 4,
        role: "close",
      }),
    ];

    const result = normalizeCollectionCommandSetListRolesByPosition(picks);

    expect(result.map((pick) => pick.role)).toEqual([
      "open",
      "peak",
      "ramp",
      "close",
    ]);
  });
});
