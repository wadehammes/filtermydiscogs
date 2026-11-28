import type { CollectionCommandMode } from "src/lib/validation/collectionCommandMode.schemas";
import { isCollectionCommandFilterPrompt } from "src/utils/collectionCommandFilterPrompt";
import { isCollectionCommandSetListPrompt } from "src/utils/collectionCommandSetListPrompt";

export type CollectionCommandHeuristicMode = CollectionCommandMode | null;

export const resolveCollectionCommandHeuristicMode = (
  prompt: string,
): CollectionCommandHeuristicMode => {
  if (isCollectionCommandSetListPrompt(prompt)) {
    return "setList";
  }

  if (isCollectionCommandFilterPrompt(prompt)) {
    return "filter";
  }

  return null;
};
