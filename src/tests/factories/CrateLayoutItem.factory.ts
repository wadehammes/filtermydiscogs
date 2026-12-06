import { releaseFactory } from "src/tests/factories/Release.factory";
import type {
  CrateLayoutItem,
  CrateLayoutMarkerItem,
  CrateLayoutReleaseItem,
} from "src/types/crate.types";

type CrateLayoutReleaseItemOverrides = {
  instance_id?: CrateLayoutReleaseItem["instance_id"];
  sort_order?: CrateLayoutReleaseItem["sort_order"];
  release?: CrateLayoutReleaseItem["release"];
  found_at?: CrateLayoutReleaseItem["found_at"];
  section_id?: CrateLayoutReleaseItem["section_id"];
};

export const crateLayoutMarkerItemFactory = {
  build(
    id: string,
    sortOrder: number,
    attributes: Partial<CrateLayoutMarkerItem> = {},
  ): CrateLayoutMarkerItem {
    return {
      kind: "marker",
      id,
      label: id,
      sort_order: sortOrder,
      parent_id: null,
      accent_key: null,
      ...attributes,
    };
  },
};

export const crateLayoutReleaseItemFactory = {
  build(
    instanceId: string,
    sortOrder: number,
    sectionId: string | null = null,
    attributes: CrateLayoutReleaseItemOverrides = {},
  ): CrateLayoutReleaseItem {
    return {
      kind: "release",
      instance_id: instanceId,
      sort_order: sortOrder,
      section_id: sectionId,
      release: releaseFactory.build({ instance_id: instanceId }),
      found_at: null,
      ...attributes,
    };
  },
};

export const crateLayoutItemFactory = {
  marker: crateLayoutMarkerItemFactory.build,
  release: crateLayoutReleaseItemFactory.build,
  list(items: CrateLayoutItem[]): CrateLayoutItem[] {
    return items;
  },
};
