import { beforeAll, describe, expect, it, jest } from "@jest/globals";
import { createDbModuleMock } from "src/tests/mocks/mockDb";

const dbMock = createDbModuleMock();

jest.mock("src/lib/db", () => dbMock);

type LayoutQueryModule = typeof import("src/lib/crate-layout-query.server");

let hasCrateSetMarkerDelegate: LayoutQueryModule["hasCrateSetMarkerDelegate"];

beforeAll(async () => {
  ({ hasCrateSetMarkerDelegate } = await import(
    "src/lib/crate-layout-query.server"
  ));
});

describe("hasCrateSetMarkerDelegate", () => {
  it("returns true when CrateSetMarkers.where is callable on the orm mock", () => {
    expect(hasCrateSetMarkerDelegate()).toBe(true);
  });

  it("detects CrateSetMarkers via where, not in, because Prisma orm.public is get-only", () => {
    const delegate = { where: jest.fn() };
    const prismaStyleOrm = new Proxy(
      {},
      {
        get: (_target, prop) =>
          prop === "CrateSetMarkers" ? delegate : undefined,
      },
    );

    expect("CrateSetMarkers" in prismaStyleOrm).toBe(false);
    expect(
      typeof (prismaStyleOrm as { CrateSetMarkers?: { where: unknown } })
        .CrateSetMarkers?.where,
    ).toBe("function");
  });

  it("returns false when CrateSetMarkers is missing from orm", () => {
    const { CrateSetMarkers } = dbMock.orm;

    try {
      Reflect.deleteProperty(dbMock.orm, "CrateSetMarkers");
      expect(hasCrateSetMarkerDelegate()).toBe(false);
    } finally {
      dbMock.orm.CrateSetMarkers = CrateSetMarkers;
    }
  });

  it("returns false when CrateSetMarkers.where is not a function", () => {
    const markerDelegate = dbMock.orm.CrateSetMarkers;
    const { where } = markerDelegate;

    try {
      Reflect.deleteProperty(markerDelegate, "where");
      expect(hasCrateSetMarkerDelegate()).toBe(false);
    } finally {
      markerDelegate.where = where;
    }
  });
});
