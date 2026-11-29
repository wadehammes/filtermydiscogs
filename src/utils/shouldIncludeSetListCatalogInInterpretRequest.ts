import { resolveCollectionCommandHeuristicMode } from "src/utils/collectionCommandInterpretMode";

export const shouldIncludeSetListCatalogInInterpretRequest = (
  prompt: string,
): boolean => resolveCollectionCommandHeuristicMode(prompt) !== "filter";
