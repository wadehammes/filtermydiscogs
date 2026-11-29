import type { CollectionCommandSetListRecommendation } from "src/lib/validation/collectionCommandSetList.schemas";

export type CollectionCommandSetListPickReportSession = {
  prompt: string;
  previewSetList: CollectionCommandSetListRecommendation;
};
