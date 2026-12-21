import { CRATE_LAYOUT_SORT_STEP } from "src/constants/crate";
import type {
  CrateLayoutPutItem,
  CrateReleaseItem,
  CrateSetMarker,
} from "src/types/crate.types";

export const applyE2eCrateLayoutPut = (
  items: CrateLayoutPutItem[],
  releases: CrateReleaseItem[],
):
  | { markers: CrateSetMarker[]; releases: CrateReleaseItem[] }
  | { error: string } => {
  const markers: CrateSetMarker[] = [];
  const orderedReleases: CrateReleaseItem[] = [];
  const releaseByInstanceId = new Map(
    releases.map((item) => [String(item.release.instance_id), item]),
  );
  const seenInstanceIds = new Set<string>();

  for (const [index, item] of items.entries()) {
    const sort_order = (index + 1) * CRATE_LAYOUT_SORT_STEP;

    if (item.kind === "marker") {
      markers.push({
        id: "id" in item ? item.id : `marker-${index + 1}`,
        label: item.label,
        sort_order,
        parent_id: item.parent_id ?? null,
        accent_key: item.accent_key ?? null,
      });
      continue;
    }

    if (seenInstanceIds.has(item.instance_id)) {
      return { error: "Each release may appear only once in the layout" };
    }

    const releaseItem = releaseByInstanceId.get(item.instance_id);
    if (!releaseItem) {
      return { error: `Release ${item.instance_id} is not in this crate` };
    }

    seenInstanceIds.add(item.instance_id);
    orderedReleases.push({
      ...releaseItem,
      sort_order,
      section_id: item.section_id ?? null,
    });
  }

  if (seenInstanceIds.size !== releases.length) {
    return { error: "Layout must include every release in the crate" };
  }

  return { markers, releases: orderedReleases };
};
