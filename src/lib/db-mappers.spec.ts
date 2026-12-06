import { describe, expect, it } from "@jest/globals";
import {
  mapCrateReleaseLayoutRow,
  mapCrateRow,
  mapCrateSetMarkerLayoutRow,
} from "src/lib/db-mappers";
import { crateFactory } from "src/tests/factories/Crate.factory";
import { crateSetMarkerFactory } from "src/tests/factories/CrateSetMarker.factory";
import { releaseFactory } from "src/tests/factories/Release.factory";

describe("db-mappers", () => {
  it("maps camelCase crate rows to snake_case API fields", () => {
    const crate = crateFactory.build({
      id: "crate-1",
      user_id: 42,
      name: "Favorites",
      username: null,
      is_default: true,
      private: false,
      packed_enabled: true,
      notes: null,
    });

    const result = mapCrateRow({
      userId: crate.user_id,
      id: crate.id,
      name: crate.name,
      username: crate.username,
      isDefault: crate.is_default,
      private: crate.private,
      packedEnabled: crate.packed_enabled,
      notes: crate.notes,
      createdAt: crate.created_at,
      updatedAt: crate.updated_at.toISOString(),
    });

    expect(result).toEqual({
      ...crate,
      updated_at: new Date(crate.updated_at.toISOString()),
    });
  });

  it("maps layout release rows and treats missing found_at and section as null", () => {
    const release = releaseFactory.build({ instance_id: "inst-1" });

    const result = mapCrateReleaseLayoutRow({
      releaseData: release,
      foundAt: null,
      sortOrder: 2000,
    });

    expect(result).toEqual({
      release_data: release,
      found_at: null,
      sort_order: 2000,
      section_id: null,
    });
  });

  it("maps layout found_at strings to Date and keeps section_id", () => {
    const release = releaseFactory.build();
    const foundAt = "2026-07-27T00:00:00.000Z";

    const result = mapCrateReleaseLayoutRow({
      releaseData: release,
      foundAt,
      sortOrder: 1000,
      sectionId: "section-a",
    });

    expect(result.found_at).toEqual(new Date(foundAt));
    expect(result.section_id).toBe("section-a");
    expect(result.sort_order).toBe(1000);
    expect(result.release_data).toBe(release);
  });

  it("maps set marker rows and defaults omitted parent and accent to null", () => {
    const marker = crateSetMarkerFactory.build({
      id: "marker-1",
      label: "Warmup",
      sortOrder: 1000,
      parentId: "parent-1",
      accentKey: "amber",
    });

    expect(
      mapCrateSetMarkerLayoutRow({
        id: marker.id,
        label: marker.label,
        sortOrder: marker.sortOrder,
        parentId: marker.parentId,
        accentKey: marker.accentKey,
      }),
    ).toEqual({
      id: marker.id,
      label: marker.label,
      sort_order: marker.sortOrder,
      parent_id: marker.parentId,
      accent_key: marker.accentKey,
    });

    expect(
      mapCrateSetMarkerLayoutRow({
        id: marker.id,
        label: marker.label,
        sortOrder: marker.sortOrder,
      }),
    ).toEqual({
      id: marker.id,
      label: marker.label,
      sort_order: marker.sortOrder,
      parent_id: null,
      accent_key: null,
    });
  });
});
