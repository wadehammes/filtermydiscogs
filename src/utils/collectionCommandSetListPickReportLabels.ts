import type { CollectionCommandSetListPickReportCategory } from "src/lib/validation/collectionCommandSetListPickReport.schemas";
import { COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_VALUES } from "src/lib/validation/collectionCommandSetListPickReport.schemas";

export const COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_LABELS: Record<
  CollectionCommandSetListPickReportCategory,
  string
> = {
  pick_wrong_role: "Wrong role for this slot",
  pick_should_not_include: "Shouldn't be in this set",
  pick_wrong_fit: "Doesn't fit my brief for this pick",
  pick_other: "Something else about this pick",
};

export const COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_OPTIONS =
  COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_VALUES.map((value) => ({
    value,
    label: COLLECTION_COMMAND_SET_LIST_PICK_REPORT_CATEGORY_LABELS[value],
  }));
