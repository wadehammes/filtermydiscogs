import { CRATE_NAME_MAX_LENGTH } from "src/constants/crate";
import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";

export const resolveCollectionCommandSetListCrateName = (
  setList: CollectionCommandSetListRecommendation,
): string => {
  const suggested = setList.suggestedCrateName.trim();
  const title = setList.setTitle.trim();
  const preferredName = suggested.length > 0 ? suggested : title;

  if (preferredName.length === 0) {
    return "Set crate";
  }

  return preferredName.length > CRATE_NAME_MAX_LENGTH
    ? preferredName.slice(0, CRATE_NAME_MAX_LENGTH)
    : preferredName;
};
