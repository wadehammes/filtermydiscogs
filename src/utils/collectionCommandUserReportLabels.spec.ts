import { describe, expect, it } from "@jest/globals";
import { COLLECTION_COMMAND_USER_REPORT_CATEGORY_VALUES } from "src/lib/validation/collectionCommandUserReport.schemas";
import {
  COLLECTION_COMMAND_USER_REPORT_CATEGORY_LABELS,
  COLLECTION_COMMAND_USER_REPORT_CATEGORY_OPTIONS,
} from "src/utils/collectionCommandUserReportLabels";

describe("collectionCommandUserReportLabels", () => {
  it("when building category options, covers every enum value with a label", () => {
    expect(COLLECTION_COMMAND_USER_REPORT_CATEGORY_OPTIONS).toHaveLength(
      COLLECTION_COMMAND_USER_REPORT_CATEGORY_VALUES.length,
    );

    for (const value of COLLECTION_COMMAND_USER_REPORT_CATEGORY_VALUES) {
      const option = COLLECTION_COMMAND_USER_REPORT_CATEGORY_OPTIONS.find(
        (item) => item.value === value,
      );

      expect(option?.label).toBe(
        COLLECTION_COMMAND_USER_REPORT_CATEGORY_LABELS[value],
      );
    }
  });
});
