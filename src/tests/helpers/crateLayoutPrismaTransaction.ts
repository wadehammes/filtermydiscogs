import type { jest } from "@jest/globals";
import type { DbTransaction } from "src/lib/db";

type JestMockFn = jest.Mock<(...args: unknown[]) => unknown>;

export type CrateLayoutMarkerReferenceClearTx = {
  crateRelease: { updateMany: JestMockFn };
  crateSetMarker: { updateMany: JestMockFn };
};

export type CrateLayoutApplyUpdateTx = {
  crateRelease: { update: JestMockFn; updateMany: JestMockFn };
  crateSetMarker: {
    updateMany: JestMockFn;
    deleteMany: JestMockFn;
    upsert: JestMockFn;
  };
};

export const asDbTransactionClient = (
  tx: CrateLayoutMarkerReferenceClearTx | CrateLayoutApplyUpdateTx,
): DbTransaction => tx as unknown as DbTransaction;

export const crateLayoutMarkerReferenceClearTx = (
  releaseUpdateMany: JestMockFn,
  markerUpdateMany: JestMockFn,
): DbTransaction =>
  asDbTransactionClient({
    crateRelease: { updateMany: releaseUpdateMany },
    crateSetMarker: { updateMany: markerUpdateMany },
  });

export const crateLayoutApplyUpdateTx = (
  releaseUpdate: JestMockFn,
  releaseUpdateMany: JestMockFn,
  markerUpdateMany: JestMockFn,
  markerDeleteMany: JestMockFn,
  markerUpsert: JestMockFn,
): DbTransaction =>
  asDbTransactionClient({
    crateRelease: { update: releaseUpdate, updateMany: releaseUpdateMany },
    crateSetMarker: {
      updateMany: markerUpdateMany,
      deleteMany: markerDeleteMany,
      upsert: markerUpsert,
    },
  });
