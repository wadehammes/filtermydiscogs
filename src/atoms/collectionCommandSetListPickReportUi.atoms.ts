import { atom } from "jotai";
import type { CollectionCommandSetListPickReportOpenRequest } from "src/utils/collectionCommandSetListPickReportDialogBridge";

export const collectionCommandSetListPickReportRequestAtom =
  atom<CollectionCommandSetListPickReportOpenRequest | null>(null);
